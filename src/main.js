import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './styles/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

app.mount('#app')

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const { registerSW } = await import('virtual:pwa-register')
      registerSW({
        immediate: true,
        onRegisteredSW(swScriptUrl) {
          console.log('Service Worker 已注册:', swScriptUrl)
        },
        onOfflineReady() {
          console.log('应用已准备好离线使用')
        }
      })
    } catch (e) {
      console.log('PWA 注册失败:', e)
    }
  })
}
