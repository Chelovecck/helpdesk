import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Фронтенд обращается к Django через прокси, поэтому cookie-сессия и CSRF
// работают как при одном источнике (same-origin).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: false,
      },
    },
  },
})
