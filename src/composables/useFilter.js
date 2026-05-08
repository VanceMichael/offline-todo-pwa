import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useTaskStore } from '../stores/taskStore'

export function useFilter() {
  const taskStore = useTaskStore()
  const { tasks } = storeToRefs(taskStore)

  const filters = ref({
    isCompleted: undefined,
    categoryId: '',
    priority: '',
    tag: ''
  })

  const filteredTasks = ref([])

  const availableTags = computed(() => {
    const allTags = new Set()
    tasks.value.forEach(task => {
      if (task.tags && task.tags.length > 0) {
        task.tags.forEach(tag => allTags.add(tag))
      }
    })
    return Array.from(allTags).map(tag => ({ name: tag }))
  })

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

  watch(tasks, () => {
    applyFilters()
  }, { deep: true })

  onMounted(() => {
    applyFilters()
  })

  return {
    filters,
    filteredTasks,
    availableTags,
    applyFilters
  }
}
