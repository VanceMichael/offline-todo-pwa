import { ref } from 'vue'

export function useTaskActions(taskStore, applyFilters) {
  const showDeleteModal = ref(false)
  const taskToDelete = ref(null)
  
  const {
    toggleTaskCompletion,
    deleteTask: deleteTaskFromStore
  } = taskStore
  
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
