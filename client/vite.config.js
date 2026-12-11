import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Cấu hình Vite (công cụ chạy và đóng gói giao diện React).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Khi Người A chạy backend ở cổng 3000, mọi request /api và /socket.io
    // từ giao diện sẽ được Vite chuyển tiếp sang đó. Nhờ vậy giao diện và API
    // chung một địa chỉ, cookie device_token hoạt động bình thường.
    // Lúc đang dùng mock (VITE_DUNG_MOCK=true) thì phần này không dùng tới.
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
})
