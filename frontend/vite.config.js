import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  
  // 开发服务器
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  },

  // 生产构建
  build: {
    outDir: 'dist',
    sourcemap: false,
    // 产物会用 Nginx 直接托管，/api 请求反向代理到后端
    // 所以 base 用默认的 '/'（根路径）即可
  }
})
