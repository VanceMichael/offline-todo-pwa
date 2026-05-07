import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\./,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 // 1 day
              }
            }
          }
        ]
      },
      manifest: {
        name: '离线待办事项',
        short_name: '待办事项',
        description: '一个离线优先的待办事项PWA应用',
        theme_color: '#4F46E5',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=checklist%20icon%20simple%20flat%20design%20blue%20color%20512x512&image_size=square_hd',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=checklist%20icon%20simple%20flat%20design%20blue%20color%20192x192&image_size=square',
            sizes: '192x192',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})
