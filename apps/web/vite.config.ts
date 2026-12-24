import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const proxy = {
  '/api': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
  '/robots.txt': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
  '/sitemap.xml': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    proxy,
  },
  preview: {
    port: 4173,
    proxy,
  },
})
