/** Các hàm nhỏ dùng ở nhiều màn hình khách. */

/** 55000 → "55.000" (kiểu Việt Nam, dùng cho cả VI lẫn EN). */
export const dinhDangTien = (so: number) => new Intl.NumberFormat('vi-VN').format(so);

/** Mã yêu cầu ngẫu nhiên để chống gửi trùng đơn (B5). */
export function taoMaYeuCau(): string {
  // randomUUID chỉ có trên trang HTTPS hoặc localhost.
  if (typeof globalThis.crypto?.randomUUID === 'function') return crypto.randomUUID();
  // Dự phòng cho trình duyệt cũ / trang http thường.
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Số giây còn lại → "4:05". */
export function dinhDangDemNguoc(giay: number): string {
  const g = Math.max(0, Math.ceil(giay));
  return `${Math.floor(g / 60)}:${String(g % 60).padStart(2, '0')}`;
}

/** Dữ liệu đọc từ localStorage/sessionStorage; hỏng thì trả giá trị mặc định. */
export function docLuu<T>(kho: Storage, khoa: string, macDinh: T): T {
  try {
    const s = kho.getItem(khoa);
    return s ? (JSON.parse(s) as T) : macDinh;
  } catch {
    return macDinh;
  }
}
