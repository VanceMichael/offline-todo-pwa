import { defineStore } from 'pinia'
import { ref } from 'vue'

let toastIdCounter = 0

export const useToastStore = defineStore('toast', () => {
  const toasts = ref([])

  function showToast(message, type = 'info') {
    const id = ++toastIdCounter
    const toast = {
      id,
      message,
      type
    }
    toasts.value.push(toast)

    setTimeout(() => {
      removeToast(id)
    }, 3000)

    return id
  }

  function removeToast(id) {
    const index = toasts.value.findIndex(t => t.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }

  function success(message) {
    return showToast(message, 'success')
  }

  function error(message) {
    return showToast(message, 'error')
  }

  function warning(message) {
    return showToast(message, 'warning')
  }

  function info(message) {
    return showToast(message, 'info')
  }

  return {
    toasts,
    showToast,
    removeToast,
    success,
    error,
    warning,
    info
  }
})
