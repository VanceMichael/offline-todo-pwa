<template>
  <div class="task-detail-page">
    <div class="page-header">
      <router-link to="/" class="btn btn-secondary">
        <span>←</span> 返回列表
      </router-link>
      <div class="header-actions">
        <router-link :to="`/task/edit/${task?.id}`" class="btn btn-secondary">
          编辑任务
        </router-link>
        <button class="btn btn-danger" @click="confirmDelete">
          删除任务
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="!task" class="empty-state">
      <div class="empty-icon">❓</div>
      <h3 class="empty-title">任务不存在</h3>
      <p class="empty-text">该任务可能已被删除</p>
    </div>

    <div v-else class="task-detail-content">
      <div class="task-main card">
        <div class="task-header">
          <div 
            class="task-checkbox" 
            :class="{ checked: task.isCompleted }"
            @click="toggleCompletion"
          >
            <span v-if="task.isCompleted">✓</span>
          </div>
          <h1 class="task-title" :class="{ completed: task.isCompleted }">
            {{ task.title }}
          </h1>
        </div>

        <div class="task-meta-row">
          <span class="badge" :class="`badge-${task.priority || 'default'}`">
            {{ getPriorityLabel(task.priority) }}
          </span>
          <span v-if="category" class="category-badge">
            📁 {{ category.name }}
          </span>
          <span v-if="task.dueDate" class="due-date" :class="{ overdue: isOverdue }">
            📅 {{ formatDate(task.dueDate) }}
            <span v-if="isOverdue" class="overdue-badge">已过期</span>
          </span>
        </div>

        <div v-if="task.description" class="task-description">
          <h3 class="section-subtitle">描述</h3>
          <p>{{ task.description }}</p>
        </div>

        <div v-if="task.tags && task.tags.length > 0" class="task-tags">
          <h3 class="section-subtitle">标签</h3>
          <div class="tags-container">
            <span v-for="(tag, index) in task.tags" :key="index" class="tag">
              {{ tag }}
            </span>
          </div>
        </div>

        <div class="task-timestamps">
          <div class="timestamp-item">
            <span class="timestamp-label">创建时间：</span>
            <span class="timestamp-value">{{ formatDateTime(task.createdAt) }}</span>
          </div>
          <div class="timestamp-item">
            <span class="timestamp-label">更新时间：</span>
            <span class="timestamp-value">{{ formatDateTime(task.updatedAt) }}</span>
          </div>
        </div>
      </div>

      <div class="task-sidebar">
        <div class="pomodoro-card card">
          <h3 class="card-title">🍅 番茄钟</h3>
          <p class="card-description">为此任务开启专注计时</p>
          <router-link 
            to="/timer" 
            class="btn btn-primary w-full"
            @click="selectTaskForPomodoro"
          >
            开始专注
          </router-link>
        </div>

        <div class="quick-actions-card card">
          <h3 class="card-title">⚡ 快捷操作</h3>
          <div class="action-buttons">
            <button 
              class="action-btn" 
              :class="{ active: !task.isCompleted }"
              @click="toggleCompletion"
            >
              <span class="action-icon">{{ task.isCompleted ? '↩️' : '✅' }}</span>
              <span class="action-text">{{ task.isCompleted ? '标记为待完成' : '标记为完成' }}</span>
            </button>
            <router-link :to="`/task/edit/${task?.id}`" class="action-btn">
              <span class="action-icon">✏️</span>
              <span class="action-text">编辑任务</span>
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <div v-if="task" class="subtasks-section card">
      <div class="section-header">
        <h3 class="section-title">📋 子任务</h3>
        <span class="subtask-count">
          {{ completedSubtasks.length }} / {{ subtasks.length }} 已完成
        </span>
      </div>

      <div v-if="subtasks.length === 0" class="empty-subtasks">
        <p>暂无子任务</p>
        <router-link :to="`/task/edit/${task?.id}`" class="btn btn-secondary btn-sm">
          添加子任务
        </router-link>
      </div>

      <div v-else class="subtasks-list">
        <div 
          v-for="subtask in subtasks" 
          :key="subtask.id" 
          class="subtask-item"
          :class="{ completed: subtask.isCompleted }"
        >
          <div 
            class="subtask-checkbox" 
            @click="toggleSubtask(subtask)"
          >
            <span v-if="subtask.isCompleted">✓</span>
          </div>
          <span class="subtask-title">{{ subtask.title }}</span>
        </div>
      </div>

      <div class="progress-bar-container">
        <div 
          class="progress-bar" 
          :style="{ width: `${subtasks.length > 0 ? (completedSubtasks.length / subtasks.length) * 100 : 0}%` }"
        ></div>
      </div>
    </div>

    <div v-if="showDeleteModal" class="modal-overlay">
      <div class="modal-content card">
        <h3>确认删除</h3>
        <p>确定要删除任务 "{{ task?.title }}" 吗？此操作不可撤销。</p>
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
import { useRoute, useRouter } from 'vue-router'
import { useTaskStore } from '../stores/taskStore'
import { usePomodoroStore } from '../stores/pomodoroStore'

const route = useRoute()
const router = useRouter()
const taskStore = useTaskStore()
const pomodoroStore = usePomodoroStore()

const isLoading = ref(true)
const task = ref(null)
const subtasks = ref([])
const showDeleteModal = ref(false)

const { categories } = storeToRefs(taskStore)

const { 
  getTaskById, 
  toggleTaskCompletion, 
  deleteTask: deleteTaskFromStore,
  getSubtasks,
  updateSubtask
} = taskStore

const category = computed(() => {
  if (!task.value || !task.value.categoryId) return null
  return categories.value.find(c => c.id === task.value.categoryId)
})

const isOverdue = computed(() => {
  if (!task.value || task.value.isCompleted || !task.value.dueDate) return false
  const today = new Date().toISOString().split('T')[0]
  return task.value.dueDate < today
})

const completedSubtasks = computed(() => {
  return subtasks.value.filter(st => st.isCompleted)
})

function getPriorityLabel(priority) {
  const labels = {
    high: '高优先级',
    medium: '中优先级',
    low: '低优先级'
  }
  return labels[priority] || '默认'
}

function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })
}

function formatDateTime(dateString) {
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

async function loadTask() {
  isLoading.value = true
  try {
    const taskId = Number(route.params.id)
    task.value = await getTaskById(taskId)
    
    if (task.value) {
      subtasks.value = await getSubtasks(taskId)
    }
  } catch (error) {
    console.error('加载任务失败:', error)
  } finally {
    isLoading.value = false
  }
}

async function toggleCompletion() {
  if (task.value) {
    await toggleTaskCompletion(task.value.id)
    task.value = await getTaskById(task.value.id)
  }
}

async function toggleSubtask(subtask) {
  await updateSubtask(subtask.id, { isCompleted: !subtask.isCompleted })
  subtasks.value = await getSubtasks(task.value.id)
}

function selectTaskForPomodoro() {
  pomodoroStore.setTimer('work', task.value)
}

function confirmDelete() {
  showDeleteModal.value = true
}

function cancelDelete() {
  showDeleteModal.value = false
}

async function deleteTask() {
  if (task.value) {
    await deleteTaskFromStore(task.value.id)
    router.push('/')
  }
}

watch(() => route.params.id, () => {
  loadTask()
})

onMounted(() => {
  loadTask()
})
</script>

<style scoped>
.task-detail-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.task-detail-content {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 2rem;
  margin-bottom: 2rem;
}

.task-main {
  padding: 2rem;
}

.task-header {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.task-checkbox {
  width: 32px;
  height: 32px;
  border: 2px solid #D1D5DB;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  margin-top: 0.25rem;
}

.task-checkbox:hover {
  border-color: #4F46E5;
}

.task-checkbox.checked {
  background: #4F46E5;
  border-color: #4F46E5;
}

.task-checkbox span {
  color: white;
  font-weight: bold;
  font-size: 1.1rem;
}

.task-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1F2937;
  margin: 0;
  flex: 1;
}

.task-title.completed {
  text-decoration: line-through;
  color: #9CA3AF;
}

.task-meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 2rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid #E5E7EB;
}

.category-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  background: #FEF3C7;
  color: #D97706;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.due-date {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  background: #EEF2FF;
  color: #4F46E5;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-weight: 500;
}

.due-date.overdue {
  background: #FEE2E2;
  color: #DC2626;
}

.overdue-badge {
  background: #DC2626;
  color: white;
  padding: 0.125rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  margin-left: 0.5rem;
}

.section-subtitle {
  font-size: 0.875rem;
  font-weight: 600;
  color: #6B7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.5rem;
}

.task-description p {
  font-size: 1rem;
  line-height: 1.75;
  color: #374151;
  white-space: pre-wrap;
}

.task-tags {
  margin-top: 1.5rem;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.task-timestamps {
  display: flex;
  flex-wrap: wrap;
  gap: 2rem;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #E5E7EB;
}

.timestamp-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.timestamp-label {
  font-size: 0.75rem;
  color: #9CA3AF;
}

.timestamp-value {
  font-size: 0.875rem;
  color: #6B7280;
}

.task-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.pomodoro-card, .quick-actions-card {
  padding: 1.5rem;
}

.card-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 0.5rem;
}

.card-description {
  font-size: 0.875rem;
  color: #6B7280;
  margin-bottom: 1rem;
}

.w-full {
  width: 100%;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: #F9FAFB;
  border-radius: 0.5rem;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: left;
  width: 100%;
}

.action-btn:hover {
  background: #F3F4F6;
}

.action-btn.active {
  background: #EEF2FF;
}

.action-icon {
  font-size: 1.25rem;
}

.action-text {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.subtasks-section {
  padding: 2rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1F2937;
  margin: 0;
}

.subtask-count {
  font-size: 0.875rem;
  color: #6B7280;
  font-weight: 500;
}

.empty-subtasks {
  text-align: center;
  padding: 2rem;
  color: #6B7280;
}

.empty-subtasks p {
  margin-bottom: 1rem;
}

.subtasks-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.subtask-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background: #F9FAFB;
  border-radius: 0.5rem;
  transition: all 0.2s ease;
}

.subtask-item:hover {
  background: #F3F4F6;
}

.subtask-item.completed {
  opacity: 0.6;
}

.subtask-checkbox {
  width: 20px;
  height: 20px;
  border: 2px solid #D1D5DB;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.subtask-checkbox:hover {
  border-color: #4F46E5;
}

.subtask-checkbox span {
  color: #4F46E5;
  font-weight: bold;
  font-size: 0.875rem;
}

.subtask-title {
  font-size: 0.875rem;
  color: #374151;
}

.subtask-item.completed .subtask-title {
  text-decoration: line-through;
}

.progress-bar-container {
  height: 8px;
  background: #E5E7EB;
  border-radius: 4px;
  overflow: hidden;
}

.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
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

@media (max-width: 992px) {
  .task-detail-content {
    grid-template-columns: 1fr;
  }

  .task-sidebar {
    order: -1;
  }
}

@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .header-actions {
    width: 100%;
  }

  .header-actions .btn {
    flex: 1;
  }

  .task-main {
    padding: 1rem;
  }

  .task-title {
    font-size: 1.5rem;
  }

  .task-meta-row {
    flex-direction: column;
    align-items: flex-start;
  }

  .task-timestamps {
    flex-direction: column;
    gap: 1rem;
  }
}
</style>
