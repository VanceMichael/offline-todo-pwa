<template>
  <div id="app">
    <nav class="navbar">
      <div class="navbar-brand">
        <router-link to="/" class="brand-link">
          <span class="brand-icon">✅</span>
          <span class="brand-text">离线待办</span>
        </router-link>
      </div>
      
      <div class="navbar-links">
        <router-link to="/" class="nav-link" active-class="active">
          <span class="nav-icon">📋</span>
          <span>任务</span>
        </router-link>
        <router-link to="/categories" class="nav-link" active-class="active">
          <span class="nav-icon">📁</span>
          <span>分类</span>
        </router-link>
        <router-link to="/timer" class="nav-link" active-class="active">
          <span class="nav-icon">⏱️</span>
          <span>番茄钟</span>
        </router-link>
        <router-link to="/statistics" class="nav-link" active-class="active">
          <span class="nav-icon">📊</span>
          <span>统计</span>
        </router-link>
      </div>
      
      <div class="sync-status" :class="{ syncing: isSyncing }">
        <span v-if="isOnline" class="online-indicator">🟢</span>
        <span v-else class="offline-indicator">🔴</span>
        <span v-if="isSyncing" class="sync-icon">🔄</span>
      </div>
    </nav>
    
    <main class="main-content">
      <router-view />
    </main>
    
    <Toast />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useTaskStore } from './stores/taskStore'
import Toast from './components/Toast.vue'

const isOnline = ref(navigator.onLine)
const isSyncing = ref(false)
const taskStore = useTaskStore()

const handleOnline = () => {
  isOnline.value = true
  taskStore.syncPendingTasks()
}

const handleOffline = () => {
  isOnline.value = false
}

onMounted(() => {
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  
  taskStore.initializeDatabase()
})

onUnmounted(() => {
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
})
</script>

<style>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.navbar {
  background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%);
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 10px rgba(79, 70, 229, 0.3);
}

.navbar-brand .brand-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: white;
  text-decoration: none;
  font-size: 1.5rem;
  font-weight: bold;
}

.brand-icon {
  font-size: 1.75rem;
}

.navbar-links {
  display: flex;
  gap: 1rem;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  border-radius: 0.5rem;
  transition: all 0.3s ease;
}

.nav-link:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.nav-link.active {
  background: rgba(255, 255, 255, 0.2);
  color: white;
}

.nav-icon {
  font-size: 1.1rem;
}

.sync-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 0.5rem;
}

.online-indicator, .offline-indicator {
  font-size: 0.875rem;
}

.sync-icon {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.main-content {
  flex: 1;
  padding: 2rem;
  background: #F9FAFB;
}
</style>
