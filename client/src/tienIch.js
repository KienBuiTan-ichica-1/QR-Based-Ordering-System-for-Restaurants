// Các hàm nhỏ dùng ở nhiều màn hình.

// 55000 → "55.000"  (định dạng kiểu Việt Nam, dùng cho cả VI lẫn EN)
export const dinhDangTien = (so) => new Intl.NumberFormat('vi-VN').format(so)

// Tạo mã yêu cầu ngẫu nhiên để chống gửi trùng đơn (B5).
// crypto.randomUUID có sẵn trên trình duyệt hiện đại khi chạy HTTPS hoặc localhost.
export function taoMaYeuCau() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  // Dự phòng cho trình duyệt cũ / trang http thường.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

// Số giây còn lại → "4:05"
export function dinhDangDemNguoc(giay) {
  const g = Math.max(0, Math.ceil(giay))
  return `${Math.floor(g / 60)}:${String(g % 60).padStart(2, '0')}`
}
