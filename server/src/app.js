// LẮP RÁP ỨNG DỤNG EXPRESS (phần của Người B).
//
// Hàm taoUngDung nhận mọi "phụ thuộc" (kho dữ liệu, nhà cung cấp AI...) từ ngoài vào
// thay vì tự tạo. Nhờ vậy:
//   - index.js truyền kho PostgreSQL thật + AI thật;
//   - test truyền kho trong bộ nhớ + AI giả, chạy nhanh, không cần CSDL hay mạng.
//
// Khi ghép với phần của A và C: thêm route của họ vào dưới mục "Các route".
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { kiemTraOrigin } from './middleware/kiemTraOrigin.js'
import { ganThietBi } from './middleware/thietBi.js'
import { LoiApp, xuLyLoi } from './middleware/loi.js'
import { taoRouteThietBi } from './modules/thiet-bi/thietBi.route.js'
import { taoRouteMenu } from './modules/menu/menu.route.js'
import { taoDichVuMenu } from './modules/menu/menu.service.js'
import { taoRouteAi } from './modules/ai/ai.route.js'
import { taoGioiHanLuot } from './modules/ai/gioiHanLuot.js'

/**
 * @param {object} p
 * @param {object} p.kho          { thietBi, menu, ban, luotAi } — repository (Pg hoặc bộ nhớ)
 * @param {object} p.nhaCungCapAi { goiYMon, hoiDap }
 * @param {object} p.cauHinh      xem config.js
 * @param {import('pino').Logger} p.log
 */
export function taoUngDung({ kho, nhaCungCapAi, cauHinh, log, gioiHanLuot: gioiHanLuotTuNgoai }) {
  const app = express()

  // Sau proxy (Nginx, Render...) cần bật để req.ip là IP thật của khách (dùng cho F9).
  if (cauHinh.trustProxy) app.set('trust proxy', cauHinh.trustProxy)

  app.use(helmet()) // thêm các header bảo mật mặc định
  app.use(express.json({ limit: '20kb' })) // khách chỉ gửi JSON nhỏ
  app.use(cookieParser())

  // Ghi log mỗi yêu cầu: phương thức, đường dẫn, mã trả về, thời gian. KHÔNG ghi body (N10).
  app.use((req, res, next) => {
    const batDau = Date.now()
    const duongDan = req.path // lấy ngay: khi vào router con, req.path bị cắt bớt phần tiền tố
    res.on('finish', () =>
      log.info({ pt: req.method, dd: duongDan, ma: res.statusCode, ms: Date.now() - batDau }, 'yêu cầu'),
    )
    next()
  })

  const dichVuMenu = taoDichVuMenu(kho.menu)
  // index.js tạo sẵn để còn gọi donDep() định kỳ; test thì để taoUngDung tự tạo.
  const gioiHanLuot =
    gioiHanLuotTuNgoai ??
    taoGioiHanLuot({ khoLuot: kho.luotAi, toiDaThietBi: cauHinh.luotAiMoiThietBi, toiDaIp: cauHinh.luotAiMoiIp })

  // ---- Các route phía khách: luôn kiểm tra Origin (yêu cầu ghi) và gắn device_token ----
  const khach = express.Router()
  khach.use(kiemTraOrigin(cauHinh.nguonChoPhep))
  khach.use(ganThietBi(kho.thietBi, { secure: cauHinh.laProduction }))
  khach.use('/menu', taoRouteMenu(dichVuMenu, kho.ban))
  khach.use('/thiet-bi', taoRouteThietBi(kho.thietBi))
  khach.use('/ai', taoRouteAi({ dichVuMenu, nhaCungCap: nhaCungCapAi, gioiHanLuot, log }))
  app.use('/api', khach)

  app.get('/health', (req, res) => res.json({ ok: true }))

  // Đường dẫn không tồn tại
  app.use((req, res, next) => next(new LoiApp(404, 'KHONG_TIM_THAY', 'Không có API này')))
  app.use(xuLyLoi(log))
  return app
}
