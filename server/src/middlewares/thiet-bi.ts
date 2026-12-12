import crypto from 'crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { taoKhoThietBi, type KhoThietBi } from '../modules/thiet-bi/thiet-bi.repository';

/**
 * B-01: GẮN DEVICE_TOKEN CHO MỖI THIẾT BỊ KHÁCH.
 *
 * Lần đầu điện thoại khách gọi API: server tạo một chuỗi ngẫu nhiên khó đoán, lưu vào
 * bảng THIET_BI và gửi về trong cookie "device_token". Các lần sau trình duyệt tự gửi lại
 * cookie này → server biết "đây là thiết bị nào" (đếm lần nhập sai mã A6, đếm lượt AI F9,
 * gắn thiết bị vào phiên A7).
 *
 * Cookie:
 *   HttpOnly     → JavaScript trên trang không đọc được (chống đánh cắp qua XSS)
 *   SameSite=Lax → trang khác không gửi kèm cookie khi POST tới ta (chống CSRF)
 *   Secure       → khi COOKIE_SECURE=true (chạy HTTPS)
 *
 * Người A dùng lại middleware này cho các route khách của mình (vào bàn, gửi đơn...):
 *   router.use(ganThietBi())  →  đọc req.deviceToken
 */
export const TEN_COOKIE_THIET_BI = 'device_token';
const MOT_NAM_MS = 365 * 24 * 60 * 60 * 1000;
// Token hợp lệ: 64 ký tự hex (32 byte ngẫu nhiên). Cookie lạ/hỏng → cấp token mới.
const DANG_TOKEN = /^[a-f0-9]{64}$/;

export function ganThietBi(kho: KhoThietBi = taoKhoThietBi()): RequestHandler {
  return (req, res, next) => {
    (async () => {
      let token = req.cookies?.[TEN_COOKIE_THIET_BI] as string | undefined;
      // Đọc thiết bị một lần: vừa biết token có thật không, vừa lấy ngôn ngữ đã lưu.
      const thietBi = token && DANG_TOKEN.test(token) ? await kho.lay(token) : null;
      if (thietBi) {
        req.ngonNguDaLuu = thietBi.ngonNgu;
      } else {
        token = crypto.randomBytes(32).toString('hex');
        await kho.tao(token);
        res.cookie(TEN_COOKIE_THIET_BI, token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: env.COOKIE_SECURE,
          maxAge: MOT_NAM_MS,
          path: '/',
        });
      }
      req.deviceToken = token;
      next();
    })().catch(next);
  };
}
