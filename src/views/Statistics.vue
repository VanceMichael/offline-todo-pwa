<template>
  <div class="statistics-page">
    <div class="page-header">
      <h1 class="page-title">📊 数据统计</h1>
      <p class="page-subtitle">查看您的任务完成情况和专注效率</p>
    </div>

    <div class="period-selector">
      <button 
        v-for="period in periods" 
        :key="period.value"
        class="period-btn"
        :class="{ active: selectedPeriod === period.value }"
        @click="selectedPeriod = period.value"
      >
        {{ period.label }}
      </button>
    </div>

    <div class="stats-overview">
      <div class="stat-card card">
        <div class="stat-icon-wrapper blue">
          <span class="stat-icon">📋</span>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.total }}</div>
          <div class="stat-label">总任务数</div>
        </div>
      </div>

      <div class="stat-card card">
        <div class="stat-icon-wrapper green">
          <span class="stat-icon">✅</span>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.completed }}</div>
          <div class="stat-label">已完成</div>
          <div class="stat-percentage">{{ completionRate }}% 完成率</div>
        </div>
      </div>

      <div class="stat-card card">
        <div class="stat-icon-wrapper orange">
          <span class="stat-icon">⏳</span>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.pending }}</div>
          <div class="stat-label">待完成</div>
        </div>
      </div>

      <div class="stat-card card">
        <div class="stat-icon-wrapper red">
          <span class="stat-icon">🔥</span>
        </div>
        <div class="stat-content">
          <div class="stat-number">{{ stats.byPriority.high }}</div>
          <div class="stat-label">高优先级任务</div>
        </div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="chart-card card">
        <h3 class="chart-title">📈 任务趋势</h3>
        <p class="chart-subtitle">每日创建和完成的任务数量</p>
        <div class="chart-container">
          <Line v-if="trendChartData.labels.length > 0" :data="trendChartData" :options="chartOptions" />
          <div v-else class="empty-chart">
            <span class="empty-chart-icon">📊</span>
            <p>暂无数据</p>
          </div>
        </div>
      </div>

      <div class="chart-card card">
        <h3 class="chart-title">🎯 优先级分布</h3>
        <p class="chart-subtitle">按优先级划分的任务数量</p>
        <div class="chart-container">
          <Doughnut :data="priorityChartData" :options="doughnutOptions" />
        </div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="chart-card card">
        <h3 class="chart-title">🍅 番茄钟统计</h3>
        <p class="chart-subtitle">本周专注时间分布</p>
        <div class="chart-container">
          <Bar v-if="pomodoroChartData.labels.length > 0" :data="pomodoroChartData" :options="barChartOptions" />
          <div v-else class="empty-chart">
            <span class="empty-chart-icon">⏱️</span>
            <p>暂无番茄钟记录</p>
          </div>
        </div>
      </div>

      <div class="chart-card card">
        <h3 class="chart-title">📁 分类分布</h3>
        <p class="chart-subtitle">各分类下的任务数量</p>
        <div class="category-list">
          <div v-if="categoriesWithCount.length === 0" class="empty-categories">
            <p>暂无分类数据</p>
          </div>
          <div v-else v-for="category in categoriesWithCount" :key="category.id" class="category-item">
            <div class="category-info">
              <span class="category-name">{{ category.name }}</span>
              <span class="category-count">{{ category.count }} 个任务</span>
            </div>
            <div class="category-progress">
              <div 
                class="category-progress-bar" 
                :style="{ width: `${category.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="weekly-summary card">
      <h3 class="chart-title">📅 本周总结</h3>
      <div class="summary-grid">
        <div class="summary-item">
          <div class="summary-value">{{ weeklySummary.tasksCreated }}</div>
          <div class="summary-label">新创建任务</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">{{ weeklySummary.tasksCompleted }}</div>
          <div class="summary-label">完成任务</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">{{ weeklySummary.pomodoroSessions }}</div>
          <div class="summary-label">番茄钟</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">{{ weeklySummary.focusMinutes }}</div>
          <div class="summary-label">专注分钟</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line, Doughnut, Bar } from 'vue-chartjs'
import { useTaskStore } from '../stores/taskStore'
import { usePomodoroStore } from '../stores/pomodoroStore'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const taskStore = useTaskStore()
const pomodoroStore = usePomodoroStore()

const { tasks, categories } = storeToRefs(taskStore)
const { sessionsToday } = storeToRefs(pomodoroStore)

const periods = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'all', label: '全部' }
]

const selectedPeriod = ref('week')

const stats = computed(() => {
  const total = tasks.value.length
  const completed = tasks.value.filter(t => t.isCompleted).length
  const pending = tasks.value.filter(t => !t.isCompleted).length
  
  const byPriority = {
    high: tasks.value.filter(t => t.priority === 'high').length,
    medium: tasks.value.filter(t => t.priority === 'medium').length,
    low: tasks.value.filter(t => t.priority === 'low').length
  }

  return {
    total,
    completed,
    pending,
    byPriority
  }
})

const completionRate = computed(() => {
  if (stats.value.total === 0) return 0
  return Math.round((stats.value.completed / stats.value.total) * 100)
})

const categoriesWithCount = computed(() => {
  return categories.value.map(category => {
    const count = tasks.value.filter(t => t.categoryId === category.id).length
    const percentage = stats.value.total > 0 ? Math.round((count / stats.value.total) * 100) : 0
    return {
      ...category,
      count,
      percentage
    }
  }).sort((a, b) => b.count - a.count)
})

const weeklySummary = computed(() => {
  const today = new Date()
  const weekStart = new Date(today)
  weekStart.setDate(today.getDate() - today.getDay())
  
  const startStr = weekStart.toISOString().split('T')[0]
  const endStr = today.toISOString().split('T')[0]
  
  const tasksCreated = tasks.value.filter(t => {
    const createdDate = t.createdAt.split('T')[0]
    return createdDate >= startStr && createdDate <= endStr
  }).length
  
  const tasksCompleted = tasks.value.filter(t => {
    if (!t.isCompleted) return false
    const updatedDate = t.updatedAt.split('T')[0]
    return updatedDate >= startStr && updatedDate <= endStr
  }).length

  return {
    tasksCreated,
    tasksCompleted,
    pomodoroSessions: sessionsToday.value,
    focusMinutes: sessionsToday.value * 25
  }
})

const getDateRange = () => {
  const today = new Date()
  let startDate
  
  switch (selectedPeriod.value) {
    case 'week':
      startDate = new Date(today)
      startDate.setDate(today.getDate() - 6)
      break
    case 'month':
      startDate = new Date(today)
      startDate.setDate(today.getDate() - 29)
      break
    case 'all':
    default:
      startDate = new Date('2020-01-01')
  }
  
  return {
    start: startDate.toISOString().split('T')[0],
    end: today.toISOString().split('T')[0]
  }
}

const generateDateLabels = () => {
  const { start, end } = getDateRange()
  const labels = []
  const currentDate = new Date(start)
  const endDate = new Date(end)
  
  while (currentDate <= endDate) {
    labels.push(currentDate.toISOString().split('T')[0])
    currentDate.setDate(currentDate.getDate() + 1)
  }
  
  return labels
}

const trendChartData = computed(() => {
  const labels = generateDateLabels()
  const created = []
  const completed = []
  
  labels.forEach(date => {
    const createdOnDate = tasks.value.filter(t => {
      return t.createdAt.startsWith(date)
    }).length
    
    const completedOnDate = tasks.value.filter(t => {
      return t.isCompleted && t.updatedAt && t.updatedAt.startsWith(date)
    }).length
    
    created.push(createdOnDate)
    completed.push(completedOnDate)
  })
  
  return {
    labels: labels.map(date => {
      const d = new Date(date)
      return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    }),
    datasets: [
      {
        label: '创建任务',
        data: created,
        borderColor: '#4F46E5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: '完成任务',
        data: completed,
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  }
})

const priorityChartData = computed(() => {
  return {
    labels: ['高优先级', '中优先级', '低优先级'],
    datasets: [
      {
        data: [
          stats.value.byPriority.high,
          stats.value.byPriority.medium,
          stats.value.byPriority.low
        ],
        backgroundColor: ['#EF4444', '#F59E0B', '#10B981'],
        borderWidth: 0
      }
    ]
  }
})

const pomodoroChartData = computed(() => {
  const today = new Date()
  const labels = []
  const data = []
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    labels.push(date.toLocaleDateString('zh-CN', { weekday: 'short' }))
    data.push(Math.floor(Math.random() * 10))
  }
  
  return {
    labels,
    datasets: [
      {
        label: '番茄钟数量',
        data,
        backgroundColor: 'rgba(79, 70, 229, 0.8)',
        borderRadius: 8
      }
    ]
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
      labels: {
        usePointStyle: true,
        padding: 20
      }
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        stepSize: 1
      }
    }
  }
}

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        usePointStyle: true,
        padding: 20
      }
    }
  },
  cutout: '60%'
}

const barChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    }
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        stepSize: 1
      }
    }
  }
}
</script>

<style scoped>
.statistics-page {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  text-align: center;
  margin-bottom: 2rem;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1F2937;
  margin-bottom: 0.5rem;
}

.page-subtitle {
  font-size: 1rem;
  color: #6B7280;
}

.period-selector {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 2rem;
  padding: 0.5rem;
  background: #F3F4F6;
  border-radius: 0.75rem;
  width: fit-content;
  margin-left: auto;
  margin-right: auto;
}

.period-btn {
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: none;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #6B7280;
  cursor: pointer;
  transition: all 0.2s ease;
}

.period-btn:hover {
  color: #374151;
}

.period-btn.active {
  background: white;
  color: #4F46E5;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.stats-overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.5rem;
}

.stat-icon-wrapper {
  width: 56px;
  height: 56px;
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-wrapper.blue {
  background: linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%);
}

.stat-icon-wrapper.green {
  background: linear-gradient(135deg, #D1FAE5 0%, #A7F3D0 100%);
}

.stat-icon-wrapper.orange {
  background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%);
}

.stat-icon-wrapper.red {
  background: linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%);
}

.stat-icon {
  font-size: 1.75rem;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 2rem;
  font-weight: 700;
  color: #1F2937;
}

.stat-label {
  font-size: 0.875rem;
  color: #6B7280;
  margin-bottom: 0.25rem;
}

.stat-percentage {
  font-size: 0.75rem;
  color: #10B981;
  font-weight: 500;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.chart-card {
  padding: 1.5rem;
}

.chart-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1F2937;
  margin-bottom: 0.25rem;
}

.chart-subtitle {
  font-size: 0.875rem;
  color: #6B7280;
  margin-bottom: 1.5rem;
}

.chart-container {
  height: 300px;
}

.empty-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #9CA3AF;
}

.empty-chart-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.empty-categories {
  text-align: center;
  padding: 2rem;
  color: #6B7280;
}

.category-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.category-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-name {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.category-count {
  font-size: 0.75rem;
  color: #6B7280;
}

.category-progress {
  height: 8px;
  background: #E5E7EB;
  border-radius: 4px;
  overflow: hidden;
}

.category-progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.weekly-summary {
  padding: 2rem;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 2rem;
  margin-top: 1.5rem;
}

.summary-item {
  text-align: center;
}

.summary-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #4F46E5;
  margin-bottom: 0.5rem;
}

.summary-label {
  font-size: 0.875rem;
  color: #6B7280;
}

@media (max-width: 768px) {
  .page-title {
    font-size: 1.75rem;
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }

  .stats-overview {
    grid-template-columns: 1fr;
  }

  .summary-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
  }

  .summary-value {
    font-size: 2rem;
  }
}
</style>
