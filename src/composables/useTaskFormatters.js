import { storeToRefs } from 'pinia'
import { useTaskStore } from '../stores/taskStore'

export function useTaskFormatters() {
  const taskStore = useTaskStore()
  const { categories } = storeToRefs(taskStore)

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

  return {
    getPriorityLabel,
    getCategoryName,
    formatDate,
    isOverdue
  }
}
