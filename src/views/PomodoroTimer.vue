<template>
  <div class="pomodoro-page">
    <div class="page-header">
      <h1 class="page-title">🍅 番茄钟</h1>
      <p class="page-subtitle">使用番茄工作法，保持专注，提高效率</p>
    </div>

    <div class="pomodoro-container">
      <div class="timer-main card">
        <div class="timer-type-selector">
          <button 
            v-for="type in timerTypes" 
            :key="type.value"
            class="type-btn"
            :class="{ active: timerType === type.value }"
            @click="setTimer(type.value)"
          >
            {{ type.label }}
          </button>
        </div>

        <div class="timer-display">
          <div class="timer-circle">
            <svg class="progress-ring" viewBox="0 0 200 200">
              <circle 
                class="progress-ring-circle-bg"
                cx="100" 
                cy="100" 
                r="90"
              />
              <circle 
                class="progress-ring-circle"
                cx="100" 
                cy="100" 
                r="90"
                :stroke-dasharray="circumference"
                :stroke-dashoffset="circumference * (1 - progress)"
              />
            </svg>
            <div class="timer-text">
              <div class="timer-value">{{ formattedTime }}</div>
              <div class="timer-label">{{ timerLabel }}</div>
            </div>
          </div>
        </div>

        <div v-if="currentTask" class="current-task-info">
          <div class="task-info-label">当前专注任务</div>
          <div class="task-info-title">{{ currentTask.title }}</div>
        </div>

        <div class="timer-controls">
          <button 
            v-if="!isRunning && !isPaused" 
            class="btn btn-primary btn-large"
            @click="startTimer"
          >
            ▶️ 开始
          </button>
          <button 
            v-if="isRunning" 
            class="btn btn-secondary btn-large"
            @click="pauseTimer"
          >
            ⏸️ 暂停
          </button>
          <button 
            v-if="isPaused" 
            class="btn btn-primary btn-large"
            @click="resumeTimer"
          >
            ▶️ 继续
          </button>
          <button 
            v-if="isRunning || isPaused" 
            class="btn btn-danger btn-large"
            @click="resetTimer"
          >
            🔄 重置
          </button>
          <button 
            class="btn btn-secondary btn-large"
            @click="skipTimer"
          >
            ⏭️ 跳过
          </button>
        </div>
      </div>

      <div class="timer-sidebar">
        <div class="stats-card card">
          <h3 class="card-title">📊 今日统计</h3>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-icon">🍅</div>
              <div class="stat-info">
                <div class="stat-number">{{ sessionsToday }}</div>
                <div class="stat-label">完成番茄</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon">⏱️</div>
              <div class="stat-info">
                <div class="stat-number">{{ totalMinutes }}</div>
                <div class="stat-label">专注分钟</div>
              </div>
            </div>
          </div>
        </div>

        <div class="quick-tasks-card card">
          <h3 class="card-title">📋 选择任务</h3>
          <p class="card-description">选择一个任务来追踪专注时间</p>
          
          <div v-if="pendingTasks.length === 0" class="empty-tasks">
            <p>暂无待完成的任务</p>
            <router-link to="/task/create" class="btn btn-secondary btn-sm">
              创建任务
            </router-link>
          </div>

          <div v-else class="tasks-list">
            <button 
              v-for="task in pendingTasks.slice(0, 5)" 
              :key="task.id"
              class="task-item-btn"
              :class="{ selected: currentTask?.id === task.id }"
              @click="selectTask(task)"
            >
              <div class="task-item-title">{{ task.title }}</div>
              <div class="task-item-meta">
                <span class="badge" :class="`badge-${task.priority || 'default'}`">
                  {{ getPriorityLabel(task.priority) }}
                </span>
                <span v-if="task.dueDate" class="task-due">
                  📅 {{ formatShortDate(task.dueDate) }}
                </span>
              </div>
            </button>
          </div>

          <router-link v-if="pendingTasks.length > 5" to="/" class="view-all-link">
            查看全部任务 →
          </router-link>
        </div>

        <div class="settings-card card">
          <h3 class="card-title">⚙️ 时间设置</h3>
          <div class="settings-list">
            <div class="setting-item">
              <span class="setting-label">工作时长</span>
              <span class="setting-value">{{ WORK_DURATION / 60 }} 分钟</span>
            </div>
            <div class="setting-item">
              <span class="setting-label">短休息</span>
              <span class="setting-value">{{ SHORT_BREAK_DURATION / 60 }} 分钟</span>
            </div>
            <div class="setting-item">
              <span class="setting-label">长休息</span>
              <span class="setting-value">{{ LONG_BREAK_DURATION / 60 }} 分钟</span>
            </div>
          </div>
          <p class="settings-note">每完成4个番茄钟后自动进入长休息</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { usePomodoroStore } from '../stores/pomodoroStore'
import { useTaskStore } from '../stores/taskStore'

const router = useRouter()
const pomodoroStore = usePomodoroStore()
const taskStore = useTaskStore()

const {
  isRunning,
  isPaused,
  timerType,
  formattedTime,
  progress,
  currentTask,
  sessionsToday
} = storeToRefs(pomodoroStore)

const {
  WORK_DURATION,
  SHORT_BREAK_DURATION,
  LONG_BREAK_DURATION,
  setTimer,
  start,
  pause,
  resume,
  reset,
  stop,
  skip
} = pomodoroStore

const { pendingTasks } = storeToRefs(taskStore)

const circumference = 2 * Math.PI * 90

const timerTypes = [
  { value: 'work', label: '工作' },
  { value: 'shortBreak', label: '短休息' },
  { value: 'longBreak', label: '长休息' }
]

const timerLabel = computed(() => {
  const labels = {
    work: '专注工作',
    shortBreak: '短休息',
    longBreak: '长休息'
  }
  return labels[timerType.value] || '专注工作'
})

const totalMinutes = computed(() => {
  return sessionsToday.value * (WORK_DURATION / 60)
})

function getPriorityLabel(priority) {
  const labels = {
    high: '高',
    medium: '中',
    low: '低'
  }
  return labels[priority] || '默认'
}

function formatShortDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric'
  })
}

function startTimer() {
  start()
}

function pauseTimer() {
  pause()
}

function resumeTimer() {
  resume()
}

function resetTimer() {
  reset()
}

function skipTimer() {
  skip()
}

function selectTask(task) {
  setTimer('work', task)
}

onMounted(() => {
  pomodoroStore.initializePomodoro()
})

onUnmounted(() => {
  stop()
})
</script>

<style scoped>
.pomodoro-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  text-align: center;
  margin-bottom: 3rem;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1F2937;
  margin-bottom: 0.5rem;
}

.page-subtitle {
  font-size: 1.125rem;
  color: #6B7280;
}

.pomodoro-container {
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 2rem;
}

.timer-main {
  padding: 2.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.timer-type-selector {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 3rem;
  padding: 0.5rem;
  background: #F3F4F6;
  border-radius: 0.75rem;
}

.type-btn {
  padding: 0.75rem 2rem;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  font-size: 1rem;
  font-weight: 500;
  color: #6B7280;
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-btn:hover {
  color: #374151;
}

.type-btn.active {
  background: white;
  color: #4F46E5;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.timer-display {
  margin-bottom: 3rem;
}

.timer-circle {
  position: relative;
  width: 250px;
  height: 250px;
}

.progress-ring {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.progress-ring-circle-bg {
  fill: none;
  stroke: #E5E7EB;
  stroke-width: 8;
}

.progress-ring-circle {
  fill: none;
  stroke: url(#gradient);
  stroke-width: 8;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.3s ease;
}

.progress-ring defs {
  display: none;
}

.progress-ring-circle {
  stroke: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
}

@supports (stroke: url(#gradient)) {
  .progress-ring-circle {
    stroke: url(#gradient);
  }
  
  .progress-ring defs {
    display: block;
  }
}

.timer-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.timer-value {
  font-size: 4rem;
  font-weight: 700;
  color: #1F2937;
  font-variant-numeric: tabular-nums;
}

.timer-label {
  font-size: 1.125rem;
  color: #6B7280;
  margin-top: 0.5rem;
}

.current-task-info {
  text-align: center;
  margin-bottom: 2rem;
  padding: 1rem;
  background: #EEF2FF;
  border-radius: 0.75rem;
  width: 100%;
}

.task-info-label {
  font-size: 0.75rem;
  color: #6366F1;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.25rem;
}

.task-info-title {
  font-size: 1rem;
  font-weight: 500;
  color: #3730A3;
}

.timer-controls {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  justify-content: center;
}

.btn-large {
  padding: 1rem 2.5rem;
  font-size: 1rem;
}

.timer-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.stats-card, .quick-tasks-card, .settings-card {
  padding: 1.5rem;
}

.card-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 1rem;
}

.card-description {
  font-size: 0.875rem;
  color: #6B7280;
  margin-bottom: 1rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: #F9FAFB;
  border-radius: 0.5rem;
}

.stat-icon {
  font-size: 1.75rem;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1F2937;
}

.stat-label {
  font-size: 0.75rem;
  color: #6B7280;
}

.empty-tasks {
  text-align: center;
  padding: 1.5rem;
  color: #6B7280;
}

.empty-tasks p {
  margin-bottom: 1rem;
}

.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.task-item-btn {
  width: 100%;
  text-align: left;
  padding: 0.75rem;
  background: #F9FAFB;
  border: 2px solid transparent;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.task-item-btn:hover {
  background: #F3F4F6;
}

.task-item-btn.selected {
  background: #EEF2FF;
  border-color: #4F46E5;
}

.task-item-title {
  font-size: 0.875rem;
  font-weight: 500;
  color: #1F2937;
  margin-bottom: 0.25rem;
}

.task-item-meta {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.task-due {
  font-size: 0.75rem;
  color: #6B7280;
}

.view-all-link {
  display: block;
  text-align: center;
  margin-top: 1rem;
  font-size: 0.875rem;
  color: #4F46E5;
  text-decoration: none;
}

.view-all-link:hover {
  text-decoration: underline;
}

.settings-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.setting-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background: #F9FAFB;
  border-radius: 0.5rem;
}

.setting-label {
  font-size: 0.875rem;
  color: #374151;
}

.setting-value {
  font-size: 0.875rem;
  font-weight: 500;
  color: #4F46E5;
}

.settings-note {
  font-size: 0.75rem;
  color: #9CA3AF;
  margin-top: 1rem;
  text-align: center;
}

@media (max-width: 992px) {
  .pomodoro-container {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .page-title {
    font-size: 2rem;
  }

  .timer-main {
    padding: 1.5rem;
  }

  .timer-type-selector {
    flex-wrap: wrap;
  }

  .type-btn {
    flex: 1;
    min-width: 80px;
    padding: 0.75rem 1rem;
  }

  .timer-circle {
    width: 200px;
    height: 200px;
  }

  .timer-value {
    font-size: 3rem;
  }

  .timer-controls {
    flex-direction: column;
  }

  .timer-controls .btn {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
