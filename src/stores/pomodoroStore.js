import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { db } from '../db'
import { notificationService } from '../services/notificationService'

export const usePomodoroStore = defineStore('pomodoro', () => {
  const isRunning = ref(false)
  const isPaused = ref(false)
  const timerType = ref('work')
  const timeLeft = ref(25 * 60)
  const totalTime = ref(25 * 60)
  const currentTask = ref(null)
  const sessionsToday = ref(0)
  const records = ref([])
  const audioContext = ref(null)
  const intervalId = ref(null)

  const WORK_DURATION = 25 * 60
  const SHORT_BREAK_DURATION = 5 * 60
  const LONG_BREAK_DURATION = 15 * 60

  const formattedTime = computed(() => {
    const minutes = Math.floor(timeLeft.value / 60)
    const seconds = timeLeft.value % 60
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  })

  const progress = computed(() => {
    return (totalTime.value - timeLeft.value) / totalTime.value
  })

  async function initializePomodoro() {
    await loadTodayRecords()
    initAudio()
  }

  function initAudio() {
    try {
      audioContext.value = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      console.log('音频上下文创建失败:', e)
    }
  }

  function playNotificationSound() {
    if (!audioContext.value) return
    
    try {
      const oscillator = audioContext.value.createOscillator()
      const gainNode = audioContext.value.createGain()
      
      oscillator.connect(gainNode)
      gainNode.connect(audioContext.value.destination)
      
      oscillator.frequency.value = 800
      oscillator.type = 'sine'
      
      gainNode.gain.setValueAtTime(0.3, audioContext.value.currentTime)
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.value.currentTime + 0.5)
      
      oscillator.start(audioContext.value.currentTime)
      oscillator.stop(audioContext.value.currentTime + 0.5)
    } catch (e) {
      console.log('播放声音失败:', e)
    }
  }

  async function loadTodayRecords() {
    const today = new Date().toISOString().split('T')[0]
    records.value = await db.getPomodoroRecords(today)
    sessionsToday.value = records.value.length
  }

  function stop() {
    if (intervalId.value) {
      clearInterval(intervalId.value)
      intervalId.value = null
    }
    isRunning.value = false
    isPaused.value = false
  }

  function setTimer(type, task = null) {
    stop()
    timerType.value = type
    currentTask.value = task
    
    switch (type) {
      case 'work':
        totalTime.value = WORK_DURATION
        timeLeft.value = WORK_DURATION
        break
      case 'shortBreak':
        totalTime.value = SHORT_BREAK_DURATION
        timeLeft.value = SHORT_BREAK_DURATION
        break
      case 'longBreak':
        totalTime.value = LONG_BREAK_DURATION
        timeLeft.value = LONG_BREAK_DURATION
        break
    }
  }

  function start() {
    if (isRunning.value) return
    
    isRunning.value = true
    isPaused.value = false
    
    intervalId.value = setInterval(() => {
      if (timeLeft.value > 0) {
        timeLeft.value--
      } else {
        completeSession()
      }
    }, 1000)
  }

  function pause() {
    if (!isRunning.value) return
    
    isPaused.value = true
    isRunning.value = false
    
    if (intervalId.value) {
      clearInterval(intervalId.value)
      intervalId.value = null
    }
  }

  function resume() {
    start()
  }

  function reset() {
    if (intervalId.value) {
      clearInterval(intervalId.value)
      intervalId.value = null
    }
    
    isRunning.value = false
    isPaused.value = false
    timeLeft.value = totalTime.value
  }

  async function completeSession() {
    if (intervalId.value) {
      clearInterval(intervalId.value)
      intervalId.value = null
    }
    
    isRunning.value = false
    isPaused.value = false
    
    if (timerType.value === 'work') {
      const record = {
        taskId: currentTask.value?.id || null,
        startTime: new Date().toISOString(),
        duration: totalTime.value
      }
      
      await db.createPomodoroRecord(record)
      await loadTodayRecords()
      
      playNotificationSound()
      
      await notificationService.showNotification(
        '番茄钟完成',
        '太棒了！专注时间结束，休息一下吧！'
      )
      
      if (sessionsToday.value % 4 === 0) {
        setTimer('longBreak')
      } else {
        setTimer('shortBreak')
      }
    } else {
      playNotificationSound()
      
      await notificationService.showNotification(
        '休息结束',
        '休息时间结束，准备好开始下一个番茄钟了吗？'
      )
      
      setTimer('work')
    }
  }

  function skip() {
    reset()
    
    if (timerType.value === 'work') {
      if (sessionsToday.value % 4 === 0) {
        setTimer('longBreak')
      } else {
        setTimer('shortBreak')
      }
    } else {
      setTimer('work')
    }
  }

  async function getWeeklyStats() {
    const today = new Date()
    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - today.getDay())
    const startDate = weekStart.toISOString().split('T')[0]
    const endDate = today.toISOString().split('T')[0]
    
    return await db.getPomodoroStats(startDate, endDate)
  }

  return {
    isRunning,
    isPaused,
    timerType,
    timeLeft,
    totalTime,
    currentTask,
    sessionsToday,
    records,
    formattedTime,
    progress,
    WORK_DURATION,
    SHORT_BREAK_DURATION,
    LONG_BREAK_DURATION,
    initializePomodoro,
    loadTodayRecords,
    setTimer,
    start,
    pause,
    resume,
    reset,
    stop,
    completeSession,
    skip,
    getWeeklyStats
  }
})
