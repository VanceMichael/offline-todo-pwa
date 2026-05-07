<template>
  <div class="task-list-page">
    <div class="page-header">
      <h1 class="page-title">我的任务</h1>
      <router-link to="/task/create" class="btn btn-primary">
        <span>➕</span> 新建任务
      </router-link>
    </div>

    <div class="filters-section">
      <div class="filter-group">
        <label class="filter-label">状态</label>
        <select v-model="filters.isCompleted" class="form-select" @change="applyFilters">
          <option :value="undefined">全部</option>
          <option :value="false">待完成</option>
          <option :value="true">已完成</option>
        </select>
      </div>
      
      <div class="filter-group">
        <label class="filter-label">分类</label>
        <select v-model="filters.categoryId" class="form-select" @change="applyFilters">
          <option value="">全部分类</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
      </div>

      <div class="filter-group">
        <label class="filter-label">优先级</label>
        <select v-model="filters.priority" class="form-select" @change="applyFilters">
          <option value="">全部优先级</option>
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>
      </div>

      <div class="filter-group">
        <label class="filter-label">标签</label>
        <select v-model="filters.tag" class="form-select" @change="applyFilters">
          <option value="">全部标签</option>
          <option v-for="tag in availableTags" :key="tag.name" :value="tag.name">
            {{ tag.name }}
          </option>
        </select>
      </div>
    </div>

    <div class="quick-stats">
      <div class="stat-card">
        <div class="stat-icon">📋</div>
        <div class="stat-info">
          <div class="stat-value">{{ pendingTasks.length }}</div>
          <div class="stat-label">待完成</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon">✅</div>
        <div class="stat-info">
          <div class="stat-value">{{ completedTasks.length }}</div>
          <div class="stat-label">已完成</div>
        </div>
      </div>
      <div class="stat-card warning">
        <div class="stat-icon">⏰</div>
        <div class="stat-info">
          <div class="stat-value">{{ overdueTasks.length }}</div>
          <div class="stat-label">已过期</div>
        </div>
      </div>
      <div class="stat-card danger">
        <div class="stat-icon">🔥</div>
        <div class="stat-info">
          <div class="stat-value">{{ highPriorityTasks.length }}</div>
          <div class="stat-label">高优先级</div>
        </div>
      </div>
    </div>

    <div v-if="isLoading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="filteredTasks.length === 0" class="empty-state">
      <div class="empty-icon">📝</div>
      <h3 class="empty-title">暂无任务</h3>
      <p class="empty-text">点击上方按钮创建您的第一个任务</p>
    </div>

    <div v-else class="task-grid">
      <div v-for="task in filteredTasks" :key="task.id" class="task-card card">
        <div class="task-header">
          <div class="task-checkbox" @click="toggleTask(task)">
            <span v-if="task.isCompleted">✓</span>
          </div>
          <div class="task-title-wrapper">
            <h3 class="task-title" :class="{ completed: task.isCompleted }">{{ task.title }}</h3>
            <span class="badge" :class="`badge-${task.priority || 'default'}`">
              {{ getPriorityLabel(task.priority) }}
            </span>
          </div>
        </div>

        <p v-if="task.description" class="task-description">
          {{ task.description.length > 100 ? task.description.substring(0, 100) + '...' : task.description }}
        </p>

        <div class="task-meta">
          <div v-if="task.dueDate" class="task-due" :class="{ overdue: isOverdue(task) }">
            <span>📅</span>
            <span>{{ formatDate(task.dueDate) }}</span>
          </div>

          <div v-if="task.categoryId" class="task-category">
            <span>📁</span>
            <span>{{ getCategoryName(task.categoryId) }}</span>
          </div>
        </div>

        <div v-if="task.tags && task.tags.length > 0" class="task-tags">
          <span v-for="tag in task.tags" :key="tag" class="tag">
            {{ tag }}
          </span>
        </div>

        <div class="task-actions">
          <router-link :to="`/task/${task.id}`" class="btn btn-secondary btn-sm">
            查看详情
          </router-link>
          <router-link :to="`/task/edit/${task.id}`" class="btn btn-secondary btn-sm">
            编辑
          </router-link>
          <button class="btn btn-danger btn-sm" @click="confirmDelete(task)">
            删除
          </button>
        </div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="modal-overlay">
      <div class="modal-content card">
        <h3>确认删除</h3>
        <p>确定要删除任务 "{{ taskToDelete?.title }}" 吗？此操作不可撤销。</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cancelDelete">取消</button>
          <button class="btn btn-danger" @click="deleteTask">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useTaskStore } from '../stores/taskStore'

const taskStore = useTaskStore()

const filters = ref({
  isCompleted: undefined,
  categoryId: '',
  priority: '',
  tag: ''
})

const filteredTasks = ref([])
const showDeleteModal = ref(false)
const taskToDelete = ref(null)

const {
  tasks,
  categories,
  isLoading,
  pendingTasks,
  completedTasks,
  overdueTasks,
  highPriorityTasks
} = storeToRefs(taskStore)

const availableTags = computed(() => {
  const allTags = new Set()
  tasks.value.forEach(task => {
    if (task.tags && task.tags.length > 0) {
      task.tags.forEach(tag => allTags.add(tag))
    }
  })
  return Array.from(allTags).map(tag => ({ name: tag }))
})

const {
  loadTasks,
  toggleTaskCompletion,
  deleteTask: deleteTaskFromStore
} = taskStore

function applyFilters() {
  let result = [...tasks.value]
  
  if (filters.value.isCompleted !== undefined) {
    result = result.filter(t => t.isCompleted === filters.value.isCompleted)
  }
  
  if (filters.value.categoryId) {
    result = result.filter(t => t.categoryId === Number(filters.value.categoryId))
  }
  
  if (filters.value.priority) {
    result = result.filter(t => t.priority === filters.value.priority)
  }
  
  if (filters.value.tag) {
    result = result.filter(t => t.tags && t.tags.includes(filters.value.tag))
  }
  
  filteredTasks.value = result
}

function getPriorityLabel(priority) {
  const labels = {
    high: '高优先级',
    medium: '中优先级',
    low: '低优先级'
  }
  return labels[priority] || '默认'
}

function getCategoryName(categoryId) {
  const category = categories.value.find(c => c.id === categoryId)
  return category ? category.name : '未分类'
}

function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function isOverdue(task) {
  if (task.isCompleted || !task.dueDate) return false
  const today = new Date().toISOString().split('T')[0]
  return task.dueDate < today
}

async function toggleTask(task) {
  await toggleTaskCompletion(task.id)
  applyFilters()
}

function confirmDelete(task) {
  taskToDelete.value = task
  showDeleteModal.value = true
}

function cancelDelete() {
  showDeleteModal.value = false
  taskToDelete.value = null
}

async function deleteTask() {
  if (taskToDelete.value) {
    await deleteTaskFromStore(taskToDelete.value.id)
    applyFilters()
  }
  cancelDelete()
}

watch(tasks, () => {
  applyFilters()
}, { deep: true })

onMounted(() => {
  applyFilters()
})
</script>

<style scoped>
.task-list-page {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1F2937;
}

.filters-section {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 2rem;
  padding: 1rem;
  background: white;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 150px;
}

.filter-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6B7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.quick-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  background: white;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border-left: 4px solid #4F46E5;
}

.stat-card.warning {
  border-left-color: #F59E0B;
}

.stat-card.danger {
  border-left-color: #EF4444;
}

.stat-icon {
  font-size: 2rem;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1F2937;
}

.stat-label {
  font-size: 0.875rem;
  color: #6B7280;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  gap: 1rem;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #E5E7EB;
  border-top-color: #4F46E5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.task-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
}

.task-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.task-header {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
}

.task-checkbox {
  width: 24px;
  height: 24px;
  border: 2px solid #D1D5DB;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  margin-top: 0.125rem;
}

.task-checkbox:hover {
  border-color: #4F46E5;
}

.task-checkbox span {
  color: #4F46E5;
  font-weight: bold;
}

.task-title-wrapper {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  flex-wrap: wrap;
}

.task-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin: 0;
}

.task-title.completed {
  text-decoration: line-through;
  color: #9CA3AF;
}

.task-description {
  font-size: 0.875rem;
  color: #6B7280;
  line-height: 1.5;
}

.task-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  font-size: 0.75rem;
  color: #6B7280;
}

.task-due, .task-category {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.task-due.overdue {
  color: #EF4444;
  font-weight: 500;
}

.task-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.task-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.75rem;
  border-top: 1px solid #F3F4F6;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  max-width: 400px;
  width: 90%;
}

.modal-content h3 {
  margin-bottom: 1rem;
  color: #1F2937;
}

.modal-content p {
  margin-bottom: 1.5rem;
  color: #6B7280;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .filters-section {
    flex-direction: column;
  }

  .filter-group {
    min-width: 100%;
  }

  .task-grid {
    grid-template-columns: 1fr;
  }

  .task-actions {
    flex-direction: column;
  }
}
</style>
