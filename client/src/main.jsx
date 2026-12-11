// Điểm khởi động của giao diện: gắn ứng dụng React vào <div id="root"> trong index.html.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './i18n' // nạp cấu hình đa ngôn ngữ trước khi vẽ giao diện
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
