import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Dev-only: lets a single Cloudflare tunnel serve the storefront AND the API
  // (run with VITE_API_BASE_URL="" so the app calls /api on its own origin).
  server: {
    allowedHosts: true,
    proxy: {
      '/api':     { target: 'http://api.test', changeOrigin: true },
      '/uploads': { target: 'http://api.test', changeOrigin: true },
    },
  },
})
