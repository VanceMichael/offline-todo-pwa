import { ref } from 'vue'
import { useTaskStore } from '../stores/taskStore'

export function useTaskActions(applyFilters) {
  const taskStore = useTaskStore()
  const { toggleTaskCompletion, deleteTask: deleteTaskFromStore } = taskStore

  const showDeleteModal = ref(false)
  const taskToDelete = ref(null)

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

  return {
    showDeleteModal,
    taskToDelete,
    toggleTask,
    confirmDelete,
    cancelDelete,
    deleteTask
  }
}
