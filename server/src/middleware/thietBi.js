// B-01: GẮN DEVICE_TOKEN CHO MỖI THIẾT BỊ KHÁCH.
//
// Lần đầu điện thoại khách gọi API: server tạo một chuỗi ngẫu nhiên khó đoán,
// lưu vào bảng THIET_BI và gửi về trong cookie "device_token".
// Các lần sau trình duyệt tự gửi cookie này → server biết "đây là thiết bị nào"
// (dùng để đếm số lần nhập sai mã A6, đếm lượt AI F9, gắn thiết bị vào phiên A7).
//
// Cookie đặt:
//   HttpOnly  → JavaScript trên trang không đọc được (chống đánh cắp qua XSS)
//   SameSite=Lax → trang khác không gửi kèm cookie khi POST tới ta (chống CSRF)
//   Secure (chỉ khi production chạy HTTPS) → không gửi qua HTTP thường
import { randomBytes } from 'node:crypto'

export const TEN_COOKIE = 'device_token'
const MOT_NAM_MS = 365 * 24 * 60 * 60 * 1000
// Token hợp lệ: 43 ký tự base64url (32 byte ngẫu nhiên). Cookie lạ/hỏng → cấp token mới.
const DANG_TOKEN = /^[A-Za-z0-9_-]{43}$/

export const taoToken = () => randomBytes(32).toString('base64url')

/**
 * Gắn vào req: deviceToken (chuỗi) và ngonNguDaLuu ('vi' | 'en', cột THIET_BI.ngon_ngu).
 * @param {{ lay(token: string): Promise<{ngonNgu: string}|null>, tao(token: string): Promise<void> }} khoThietBi
 * @param {{ secure: boolean }} tuyChon
 */
export function ganThietBi(khoThietBi, { secure }) {
  return async (req, res, next) => {
    try {
      let token = req.cookies?.[TEN_COOKIE]
      // Đọc thiết bị một lần: vừa biết token có thật không, vừa lấy ngôn ngữ đã lưu.
      const thietBi = typeof token === 'string' && DANG_TOKEN.test(token) ? await khoThietBi.lay(token) : null
      req.ngonNguDaLuu = thietBi?.ngonNgu
      if (!thietBi) {
        token = taoToken()
        await khoThietBi.tao(token)
        res.cookie(TEN_COOKIE, token, {
          httpOnly: true,
          sameSite: 'lax',
          secure,
          maxAge: MOT_NAM_MS,
          path: '/',
        })
      }
      req.deviceToken = token
      next()
    } catch (loi) {
      next(loi)
    }
  }
}
