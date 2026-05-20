import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // 1. Разрешаем подключения с любого IP (не только localhost)
    host: true,
    
    // 2. Отключаем проверку хостов (разрешаем Ngrok)
    allowedHosts: true,

    // 3. Настройка прокси для бэкенда
    proxy: {
      '/api': 'http://localhost:3000'
    }
  }
})