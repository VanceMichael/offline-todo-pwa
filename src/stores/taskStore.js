import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '../db'
import { notificationService } from '../services/notificationService'

export const useTaskStore = defineStore('task', () => {
  const tasks = ref([])
  const categories = ref([])
  const tags = ref([])
  const subtasks = ref([])
  const isLoading = ref(false)
  const isSyncing = ref(false)

  const pendingTasks = computed(() => {
    return tasks.value.filter(t => !t.isCompleted)
  })

  const completedTasks = computed(() => {
    return tasks.value.filter(t => t.isCompleted)
  })

  const todayTasks = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return tasks.value.filter(t => t.dueDate && t.dueDate.startsWith(today))
  })

  const overdueTasks = computed(() => {
    const today = new Date().toISOString().split('T')[0]
    return tasks.value.filter(t => {
      return !t.isCompleted && t.dueDate && t.dueDate < today
    })
  })

  const highPriorityTasks = computed(() => {
    return tasks.value.filter(t => t.priority === 'high' && !t.isCompleted)
  })

  async function initializeDatabase() {
    try {
      await db.init()
      await loadAllData()
    } catch (error) {
      console.error('数据库初始化失败:', error)
    }
  }

  async function loadAllData() {
    isLoading.value = true
    try {
      await Promise.all([
        loadTasks(),
        loadCategories(),
        loadTags()
      ])
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  async function loadTasks(filters = {}) {
    try {
      tasks.value = await db.getAllTasks(filters)
    } catch (error) {
      console.error('加载任务失败:', error)
    }
  }

  async function getTaskById(id) {
    try {
      return await db.getTask(id)
    } catch (error) {
      console.error('获取任务失败:', error)
      return null
    }
  }

  async function createTask(taskData) {
    try {
      const newTask = await db.createTask(taskData)
      tasks.value.unshift(newTask)
      
      if (taskData.dueDate) {
        try {
          await notificationService.scheduleTaskReminder(newTask)
        } catch (reminderError) {
          console.error('设置任务提醒失败:', reminderError)
        }
      }
      
      return newTask
    } catch (error) {
      console.error('创建任务失败:', error)
      throw error
    }
  }

  async function updateTask(id, updates) {
    try {
      const updatedTask = await db.updateTask(id, updates)
      const index = tasks.value.findIndex(t => t.id === id)
      if (index !== -1) {
        tasks.value[index] = updatedTask
      }
      
      if (updates.dueDate || updates.title) {
        const task = await getTaskById(id)
        if (task && task.dueDate) {
          await notificationService.scheduleTaskReminder(task)
        }
      }
      
      return updatedTask
    } catch (error) {
      console.error('更新任务失败:', error)
      throw error
    }
  }

  async function deleteTask(id) {
    try {
      await db.deleteTask(id)
      tasks.value = tasks.value.filter(t => t.id !== id)
      await notificationService.cancelTaskReminder(id)
    } catch (error) {
      console.error('删除任务失败:', error)
      throw error
    }
  }

  async function toggleTaskCompletion(id) {
    const task = tasks.value.find(t => t.id === id)
    if (task) {
      await updateTask(id, { isCompleted: !task.isCompleted })
      
      if (!task.isCompleted) {
        await notificationService.showNotification(
          '任务完成',
          `恭喜！任务 "${task.title}" 已完成`
        )
      }
    }
  }

  async function loadCategories() {
    try {
      categories.value = await db.getAllCategories()
    } catch (error) {
      console.error('加载分类失败:', error)
    }
  }

  async function createCategory(categoryData) {
    try {
      const newCategory = await db.createCategory(categoryData)
      categories.value.push(newCategory)
      return newCategory
    } catch (error) {
      console.error('创建分类失败:', error)
      throw error
    }
  }

  async function updateCategory(id, updates) {
    try {
      const updatedCategory = await db.updateCategory(id, updates)
      const index = categories.value.findIndex(c => c.id === id)
      if (index !== -1) {
        categories.value[index] = updatedCategory
      }
      return updatedCategory
    } catch (error) {
      console.error('更新分类失败:', error)
      throw error
    }
  }

  async function deleteCategory(id) {
    try {
      await db.deleteCategory(id)
      categories.value = categories.value.filter(c => c.id !== id)
    } catch (error) {
      console.error('删除分类失败:', error)
      throw error
    }
  }

  async function loadTags() {
    try {
      tags.value = await db.getAllTags()
    } catch (error) {
      console.error('加载标签失败:', error)
    }
  }

  async function createTag(tagData) {
    try {
      const newTag = await db.createTag(tagData)
      tags.value.push(newTag)
      return newTag
    } catch (error) {
      console.error('创建标签失败:', error)
      throw error
    }
  }

  async function deleteTag(id) {
    try {
      await db.deleteTag(id)
      tags.value = tags.value.filter(t => t.id !== id)
    } catch (error) {
      console.error('删除标签失败:', error)
      throw error
    }
  }

  async function getSubtasks(taskId) {
    try {
      return await db.getSubtasks(taskId)
    } catch (error) {
      console.error('获取子任务失败:', error)
      return []
    }
  }

  async function createSubtask(subtaskData) {
    try {
      return await db.createSubtask(subtaskData)
    } catch (error) {
      console.error('创建子任务失败:', error)
      throw error
    }
  }

  async function updateSubtask(id, updates) {
    try {
      return await db.updateSubtask(id, updates)
    } catch (error) {
      console.error('更新子任务失败:', error)
      throw error
    }
  }

  async function deleteSubtask(id) {
    try {
      await db.deleteSubtask(id)
    } catch (error) {
      console.error('删除子任务失败:', error)
      throw error
    }
  }

  async function syncPendingTasks() {
    if (!navigator.onLine || isSyncing.value) return
    
    isSyncing.value = true
    try {
      const pendingItems = await db.getPendingSyncItems()
      
      for (const item of pendingItems) {
        try {
          console.log('同步数据:', item)
          await db.markAsSynced(item.id)
        } catch (error) {
          console.error('同步项目失败:', error)
        }
      }
      
      await db.clearSyncedItems()
    } catch (error) {
      console.error('同步失败:', error)
    } finally {
      isSyncing.value = false
    }
  }

  async function getStatistics(startDate, endDate) {
    try {
      return await db.getTaskStats(startDate, endDate)
    } catch (error) {
      console.error('获取统计数据失败:', error)
      return null
    }
  }

  return {
    tasks,
    categories,
    tags,
    subtasks,
    isLoading,
    isSyncing,
    pendingTasks,
    completedTasks,
    todayTasks,
    overdueTasks,
    highPriorityTasks,
    initializeDatabase,
    loadAllData,
    loadTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    toggleTaskCompletion,
    loadCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    loadTags,
    createTag,
    deleteTag,
    getSubtasks,
    createSubtask,
    updateSubtask,
    deleteSubtask,
    syncPendingTasks,
    getStatistics
  }
})
