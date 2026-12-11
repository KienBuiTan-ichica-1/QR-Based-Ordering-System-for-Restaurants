// B-01: KIỂM TRA ORIGIN cho các yêu cầu GHI của khách (POST/PUT/PATCH/DELETE).
//
// Vì sao cần? Cookie device_token được trình duyệt tự gửi kèm. Nếu trang web lạ
// lén gửi POST tới server ta, cookie vẫn đi theo (tấn công CSRF). SameSite=Lax đã chặn
// phần lớn, kiểm tra Origin là lớp thứ hai: trình duyệt luôn gắn header Origin vào
// yêu cầu ghi, và trang lạ không giả được header này.
//
// GET/HEAD/OPTIONS chỉ đọc nên cho qua.
import { LoiApp } from './loi.js'

const CHI_DOC = new Set(['GET', 'HEAD', 'OPTIONS'])

/** @param {string[]} nguonChoPhep  vd ['http://localhost:5173'] */
export function kiemTraOrigin(nguonChoPhep) {
  const choPhep = new Set(nguonChoPhep)
  return (req, res, next) => {
    if (CHI_DOC.has(req.method)) return next()
    const origin = req.get('origin')
    // Không có Origin (vd gọi bằng curl) hoặc Origin lạ → chặn.
    if (!origin || !choPhep.has(origin)) {
      return next(new LoiApp(403, 'SAI_NGUON', 'Yêu cầu không đến từ trang gọi món'))
    }
    next()
  }
}
