import { openDB } from 'idb'

const DB_NAME = 'OfflineTodoDB'
const DB_VERSION = 1

const STORES = {
  TASKS: 'tasks',
  CATEGORIES: 'categories',
  TAGS: 'tags',
  SUBTASKS: 'subtasks',
  POMODORO_RECORDS: 'pomodoroRecords',
  SYNC_QUEUE: 'syncQueue'
}

class DatabaseService {
  constructor() {
    this.db = null
  }

  toPlainObject(obj) {
    if (obj === null || obj === undefined) {
      return obj
    }
    if (Array.isArray(obj)) {
      return obj.map(item => this.toPlainObject(item))
    }
    if (typeof obj === 'object') {
      const plainObj = {}
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          plainObj[key] = this.toPlainObject(obj[key])
        }
      }
      return plainObj
    }
    return obj
  }

  async init() {
    if (this.db) return this.db

    this.db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        if (!db.objectStoreNames.contains(STORES.TASKS)) {
          const taskStore = db.createObjectStore(STORES.TASKS, {
            keyPath: 'id',
            autoIncrement: true
          })
          taskStore.createIndex('categoryId', 'categoryId', { unique: false })
          taskStore.createIndex('priority', 'priority', { unique: false })
          taskStore.createIndex('dueDate', 'dueDate', { unique: false })
          taskStore.createIndex('isCompleted', 'isCompleted', { unique: false })
          taskStore.createIndex('createdAt', 'createdAt', { unique: false })
          taskStore.createIndex('tags', 'tags', { unique: false, multiEntry: true })
        }

        if (!db.objectStoreNames.contains(STORES.CATEGORIES)) {
          db.createObjectStore(STORES.CATEGORIES, {
            keyPath: 'id',
            autoIncrement: true
          })
        }

        if (!db.objectStoreNames.contains(STORES.TAGS)) {
          db.createObjectStore(STORES.TAGS, {
            keyPath: 'id',
            autoIncrement: true
          })
        }

        if (!db.objectStoreNames.contains(STORES.SUBTASKS)) {
          const subtaskStore = db.createObjectStore(STORES.SUBTASKS, {
            keyPath: 'id',
            autoIncrement: true
          })
          subtaskStore.createIndex('taskId', 'taskId', { unique: false })
          subtaskStore.createIndex('isCompleted', 'isCompleted', { unique: false })
        }

        if (!db.objectStoreNames.contains(STORES.POMODORO_RECORDS)) {
          const pomodoroStore = db.createObjectStore(STORES.POMODORO_RECORDS, {
            keyPath: 'id',
            autoIncrement: true
          })
          pomodoroStore.createIndex('taskId', 'taskId', { unique: false })
          pomodoroStore.createIndex('startTime', 'startTime', { unique: false })
          pomodoroStore.createIndex('date', 'date', { unique: false })
        }

        if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
          const syncStore = db.createObjectStore(STORES.SYNC_QUEUE, {
            keyPath: 'id',
            autoIncrement: true
          })
          syncStore.createIndex('operation', 'operation', { unique: false })
          syncStore.createIndex('entityType', 'entityType', { unique: false })
          syncStore.createIndex('entityId', 'entityId', { unique: false })
        }
      }
    })

    return this.db
  }

  async createTask(task) {
    await this.init()
    const now = new Date().toISOString()
    const newTask = {
      ...task,
      isCompleted: false,
      createdAt: now,
      updatedAt: now
    }
    
    const id = await this.db.add(STORES.TASKS, this.toPlainObject(newTask))
    
    await this.addToSyncQueue({
      operation: 'create',
      entityType: 'task',
      entityId: id,
      data: { ...newTask, id }
    })
    
    return { ...newTask, id }
  }

  async getTask(id) {
    await this.init()
    return await this.db.get(STORES.TASKS, id)
  }

  async getAllTasks(filters = {}) {
    await this.init()
    let tasks = await this.db.getAll(STORES.TASKS)
    
    if (filters.isCompleted !== undefined) {
      tasks = tasks.filter(t => t.isCompleted === filters.isCompleted)
    }
    
    if (filters.categoryId) {
      tasks = tasks.filter(t => t.categoryId === filters.categoryId)
    }
    
    if (filters.priority) {
      tasks = tasks.filter(t => t.priority === filters.priority)
    }
    
    if (filters.tag) {
      tasks = tasks.filter(t => t.tags && t.tags.includes(filters.tag))
    }
    
    return tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }

  async updateTask(id, updates) {
    await this.init()
    const existingTask = await this.getTask(id)
    
    if (!existingTask) {
      throw new Error('Task not found')
    }
    
    const updatedTask = {
      ...existingTask,
      ...updates,
      id,
      updatedAt: new Date().toISOString()
    }
    
    await this.db.put(STORES.TASKS, this.toPlainObject(updatedTask))
    
    await this.addToSyncQueue({
      operation: 'update',
      entityType: 'task',
      entityId: id,
      data: updatedTask
    })
    
    return updatedTask
  }

  async deleteTask(id) {
    await this.init()
    
    const existingTask = await this.getTask(id)
    if (existingTask) {
      await this.addToSyncQueue({
        operation: 'delete',
        entityType: 'task',
        entityId: id,
        data: existingTask
      })
    }
    
    await this.db.delete(STORES.TASKS, id)
    
    const subtasks = await this.getSubtasks(id)
    for (const subtask of subtasks) {
      await this.deleteSubtask(subtask.id)
    }
  }

  async createCategory(category) {
    await this.init()
    const now = new Date().toISOString()
    const newCategory = {
      ...category,
      createdAt: now,
      updatedAt: now
    }
    
    const id = await this.db.add(STORES.CATEGORIES, this.toPlainObject(newCategory))
    return { ...newCategory, id }
  }

  async getAllCategories() {
    await this.init()
    return await this.db.getAll(STORES.CATEGORIES)
  }

  async updateCategory(id, updates) {
    await this.init()
    const existingCategory = await this.db.get(STORES.CATEGORIES, id)
    const updatedCategory = {
      ...existingCategory,
      ...updates,
      updatedAt: new Date().toISOString()
    }
    
    await this.db.put(STORES.CATEGORIES, this.toPlainObject(updatedCategory))
    return updatedCategory
  }

  async deleteCategory(id) {
    await this.init()
    await this.db.delete(STORES.CATEGORIES, id)
  }

  async createTag(tag) {
    await this.init()
    const now = new Date().toISOString()
    const newTag = {
      ...tag,
      createdAt: now,
      updatedAt: now
    }
    
    const id = await this.db.add(STORES.TAGS, this.toPlainObject(newTag))
    return { ...newTag, id }
  }

  async getAllTags() {
    await this.init()
    return await this.db.getAll(STORES.TAGS)
  }

  async deleteTag(id) {
    await this.init()
    await this.db.delete(STORES.TAGS, id)
  }

  async createSubtask(subtask) {
    await this.init()
    const now = new Date().toISOString()
    const newSubtask = {
      ...subtask,
      isCompleted: false,
      createdAt: now,
      updatedAt: now
    }
    
    const id = await this.db.add(STORES.SUBTASKS, this.toPlainObject(newSubtask))
    return { ...newSubtask, id }
  }

  async getSubtasks(taskId) {
    await this.init()
    const index = this.db.transaction(STORES.SUBTASKS).store.index('taskId')
    return await index.getAll(taskId)
  }

  async updateSubtask(id, updates) {
    await this.init()
    const existingSubtask = await this.db.get(STORES.SUBTASKS, id)
    const updatedSubtask = {
      ...existingSubtask,
      ...updates,
      updatedAt: new Date().toISOString()
    }
    
    await this.db.put(STORES.SUBTASKS, this.toPlainObject(updatedSubtask))
    return updatedSubtask
  }

  async deleteSubtask(id) {
    await this.init()
    await this.db.delete(STORES.SUBTASKS, id)
  }

  async createPomodoroRecord(record) {
    await this.init()
    const now = new Date()
    const newRecord = {
      ...record,
      date: now.toISOString().split('T')[0],
      createdAt: now.toISOString()
    }
    
    const id = await this.db.add(STORES.POMODORO_RECORDS, this.toPlainObject(newRecord))
    return { ...newRecord, id }
  }

  async getPomodoroRecords(date) {
    await this.init()
    const index = this.db.transaction(STORES.POMODORO_RECORDS).store.index('date')
    return await index.getAll(date)
  }

  async getPomodoroStats(startDate, endDate) {
    await this.init()
    const allRecords = await this.db.getAll(STORES.POMODORO_RECORDS)
    
    return allRecords.filter(record => {
      const recordDate = record.date
      return recordDate >= startDate && recordDate <= endDate
    })
  }

  async addToSyncQueue(item) {
    await this.init()
    const now = new Date().toISOString()
    const queueItem = {
      ...item,
      timestamp: now,
      synced: false
    }
    
    return await this.db.add(STORES.SYNC_QUEUE, this.toPlainObject(queueItem))
  }

  async getPendingSyncItems() {
    await this.init()
    const allItems = await this.db.getAll(STORES.SYNC_QUEUE)
    return allItems.filter(item => !item.synced)
  }

  async markAsSynced(id) {
    await this.init()
    const item = await this.db.get(STORES.SYNC_QUEUE, id)
    if (item) {
      item.synced = true
      item.syncedAt = new Date().toISOString()
      await this.db.put(STORES.SYNC_QUEUE, this.toPlainObject(item))
    }
  }

  async clearSyncedItems() {
    await this.init()
    const allItems = await this.db.getAll(STORES.SYNC_QUEUE)
    const syncedItems = allItems.filter(item => item.synced)
    
    for (const item of syncedItems) {
      await this.db.delete(STORES.SYNC_QUEUE, item.id)
    }
  }

  async getTaskStats(startDate, endDate) {
    await this.init()
    const allTasks = await this.db.getAll(STORES.TASKS)
    
    return {
      total: allTasks.length,
      completed: allTasks.filter(t => t.isCompleted).length,
      pending: allTasks.filter(t => !t.isCompleted).length,
      byPriority: {
        high: allTasks.filter(t => t.priority === 'high').length,
        medium: allTasks.filter(t => t.priority === 'medium').length,
        low: allTasks.filter(t => t.priority === 'low').length
      },
      byDate: this.groupTasksByDate(allTasks, startDate, endDate)
    }
  }

  groupTasksByDate(tasks, startDate, endDate) {
    const grouped = {}
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    for (const task of tasks) {
      const taskDate = task.createdAt.split('T')[0]
      const taskDateObj = new Date(taskDate)
      
      if (taskDateObj >= start && taskDateObj <= end) {
        if (!grouped[taskDate]) {
          grouped[taskDate] = { created: 0, completed: 0 }
        }
        grouped[taskDate].created++
        
        if (task.isCompleted) {
          grouped[taskDate].completed++
        }
      }
    }
    
    return grouped
  }
}

export const db = new DatabaseService()
