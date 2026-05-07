class NotificationService {
  constructor() {
    this.reminderTimeouts = new Map()
    this.notificationPermission = 'default'
  }

  async requestPermission() {
    if (!('Notification' in window)) {
      console.log('浏览器不支持通知')
      return false
    }

    try {
      const permission = await Notification.requestPermission()
      this.notificationPermission = permission
      return permission === 'granted'
    } catch (error) {
      console.error('请求通知权限失败:', error)
      return false
    }
  }

  async hasPermission() {
    if (!('Notification' in window)) {
      return false
    }
    return Notification.permission === 'granted'
  }

  async showNotification(title, body, options = {}) {
    const hasPermission = await this.hasPermission()
    if (!hasPermission) {
      const granted = await this.requestPermission()
      if (!granted) {
        console.log('通知权限被拒绝')
        return false
      }
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=checklist%20icon%20simple%20flat%20design%20blue%20color%20192x192&image_size=square',
        badge: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=checklist%20icon%20simple%20flat%20design%20blue%20color%2096x96&image_size=square',
        tag: 'offline-todo',
        ...options
      })

      notification.onclick = () => {
        window.focus()
        notification.close()
      }

      return true
    } catch (error) {
      console.error('显示通知失败:', error)
      return false
    }
  }

  async scheduleTaskReminder(task) {
    if (!task.dueDate) return

    this.cancelTaskReminder(task.id)

    const dueDate = new Date(task.dueDate)
    const now = new Date()
    const timeUntilDue = dueDate.getTime() - now.getTime()

    if (timeUntilDue > 0) {
      const reminderTime = Math.max(0, timeUntilDue - 15 * 60 * 1000)
      
      const timeoutId = setTimeout(() => {
        this.showNotification(
          '任务提醒',
          `任务 "${task.title}" 将在15分钟后到期！`,
          {
            tag: `task-${task.id}`,
            requireInteraction: true
          }
        )
      }, reminderTime)

      this.reminderTimeouts.set(task.id, timeoutId)
    }
  }

  cancelTaskReminder(taskId) {
    if (this.reminderTimeouts.has(taskId)) {
      clearTimeout(this.reminderTimeouts.get(taskId))
      this.reminderTimeouts.delete(taskId)
    }
  }

  cancelAllReminders() {
    for (const [taskId, timeoutId] of this.reminderTimeouts) {
      clearTimeout(timeoutId)
    }
    this.reminderTimeouts.clear()
  }

  async checkUpcomingTasks(tasks) {
    const now = new Date()
    const upcomingTasks = tasks.filter(task => {
      if (!task.dueDate || task.isCompleted) return false
      const dueDate = new Date(task.dueDate)
      const hoursUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60)
      return hoursUntilDue > 0 && hoursUntilDue <= 1
    })

    if (upcomingTasks.length > 0) {
      await this.showNotification(
        '即将到期的任务',
        `您有 ${upcomingTasks.length} 个任务即将在1小时内到期`,
        { requireInteraction: true }
      )
    }
  }

  async showWelcomeNotification() {
    await this.showNotification(
      '欢迎使用离线待办',
      '您的任务将自动保存在本地，即使离线也能正常使用'
    )
  }
}

export const notificationService = new NotificationService()
