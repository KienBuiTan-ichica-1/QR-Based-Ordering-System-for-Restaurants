// BẢNG ĐỔI GIÁ TRỊ ENUM giữa CSDL/API và mã JavaScript.
//
// Trong CSDL (PA3 4.2.15) và trong JSON của API, giá trị viết ĐÚNG NHƯ CSDL, có dấu:
//   tinh_trang 'Còn' | 'Hết', hien_thi 'Hiện' | 'Ẩn', thẻ vị 'Cay' | 'Ngọt' | 'Chua' | 'Mặn'.
// Bên trong code server dùng mã KHÔNG dấu ('Con', 'Ngot'...) cho dễ so sánh và tránh lỗi
// chuẩn hoá Unicode (chữ "ọ" có thể được lưu bằng 1 hoặc 2 ký tự).
//
// Chỉ đổi ở 2 chỗ: repository (đọc CSDL) và route (nhận/gửi JSON).

export const THE_VI = { Cay: 'Cay', Ngot: 'Ngọt', Chua: 'Chua', Man: 'Mặn' }
export const TINH_TRANG = { Con: 'Còn', Het: 'Hết' }
export const HIEN_THI = { Hien: 'Hiện', An: 'Ẩn' }

/** Mã không dấu → giá trị có dấu (gửi ra API). */
export const raApi = (bang, ma) => bang[ma] ?? ma

/** Giá trị có dấu (từ CSDL hoặc khách gửi) → mã không dấu. So khớp sau khi chuẩn hoá NFC. */
export function vaoCode(bang, giaTri) {
  const chuan = String(giaTri).normalize('NFC')
  for (const [ma, coDau] of Object.entries(bang)) if (coDau === chuan || ma === chuan) return ma
  return giaTri
}
