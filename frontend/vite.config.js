import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// прокси на Django: cookie и CSRF работают как на одном источнике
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
