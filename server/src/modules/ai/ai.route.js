// B-08: ROUTE + CONTROLLER của AI (PA3 6.2). Tên trường snake_case, giá trị thẻ vị có dấu như CSDL.
//
//   POST /api/ai/goi-y   { khau_vi[], che_do_an, ngan_sach, ghi_chu, lang }        (M04, U006)
//        → { goi_y: [{ ma_mon, ly_do, the_vi_trung? }], du_phong, so_luot_con_lai, luu_y_di_ung }
//   POST /api/ai/hoi-dap { ma_mon, cau_hoi, lang }                                  (M05, U007)
//        → { tra_loi, loai: 'ai'|'di-ung'|'du-phong', so_luot_con_lai, luu_y_di_ung }
//   GET  /api/ai/luot    → { so_luot_con_lai }
//
// Hết lượt (429 HET_LUOT_AI) vẫn kèm nội dung dùng được, KHÔNG gọi AI:
//   - goi-y: gợi ý cơ bản theo bộ lọc (U006 1a) trong goi_y, du_phong = true;
//   - hoi-dap: mô tả và nguyên liệu có sẵn của món (U007 1a) trong tra_loi, loai = 'het-luot'.
//
// Thứ tự xử lý một yêu cầu:
//   chặn spam (10 yêu cầu/phút) → kiểm tra dữ liệu (zod) → trừ lượt (F9) → gọi goiY/hoiDap
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { kiemTra, LoiApp } from '../../middleware/loi.js'
import { NGON_NGU, ngonNguCua } from '../thiet-bi/thietBi.route.js'
import { raApi, THE_VI, vaoCode } from '../menu/giaTri.js'
import { coTieuChi, goiYDuPhong, goiYMon } from './goiY.js'
import { CAU_HOI_TOI_DA, laCauHoiDiUng, thongTinCoSan, traLoiCauHoi } from './hoiDap.js'

export const LUU_Y_DI_UNG = {
  vi: 'Nội dung từ AI không thay thế thông tin dị ứng. Nếu bạn bị dị ứng, hãy hỏi nhân viên.',
  en: 'AI content does not replace allergy information. If you have allergies, please ask our staff.',
}

// Thẻ vị khách gửi: 'Cay' | 'Ngọt' | 'Chua' | 'Mặn' (như CSDL) → đổi sang mã trong code.
const theViVao = z
  .string()
  .transform((v) => vaoCode(THE_VI, v))
  .pipe(z.enum(Object.keys(THE_VI)))

const soDoGoiY = z.object({
  khau_vi: z.array(theViVao).max(4).default([]),
  che_do_an: z.string().trim().max(50).nullish(),
  ngan_sach: z.number().int().positive().max(100_000_000).nullish(), // tối đa MỖI MÓN (F1)
  ghi_chu: z.string().max(200).default(''),
  lang: z.enum(NGON_NGU).optional(),
})

const soDoHoiDap = z.object({
  ma_mon: z.number().int().positive(),
  cau_hoi: z.string().trim().min(1).max(CAU_HOI_TOI_DA),
  lang: z.enum(NGON_NGU).optional(),
})

/** Gợi ý trong code → JSON gửi khách. */
const goiYRaApi = (ds) =>
  ds.map((g) => ({
    ma_mon: g.maMon,
    ly_do: g.lyDo,
    ...(g.theViTrung && { the_vi_trung: g.theViTrung.map((v) => raApi(THE_VI, v)) }),
  }))

/**
 * @param {object} p
 * @param {{ layTatCaMon: Function }} p.dichVuMenu
 * @param {{ goiYMon: Function, hoiDap: Function }} p.nhaCungCap  AI thật hoặc AI giả
 * @param {{ dungLuot: Function, conLai: Function }} p.gioiHanLuot
 * @param {import('pino').Logger} p.log
 */
export function taoRouteAi({ dichVuMenu, nhaCungCap, gioiHanLuot, log }) {
  const r = Router()

  // Lớp chống spam ngắn hạn, độc lập với 20 lượt/24 giờ.
  r.use(
    rateLimit({
      windowMs: 60_000,
      limit: 10,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (req, res) => res.status(429).json({ code: 'GUI_QUA_NHANH', message: 'Bạn gửi quá nhanh' }),
    }),
  )

  // Chỉ ghi LOẠI lỗi của AI, không bao giờ ghi nội dung khách nhập (N10).
  const ghiLog = (loi) => log.warn({ ma: loi?.ma ?? loi?.code, ten: loi?.name, status: loi?.status }, 'AI lỗi, dùng dự phòng')

  /** Trừ lượt; hết lượt thì ném lỗi 429 kèm `noiDungKhiHet` để khách vẫn có thứ để xem. */
  async function truLuot(req, noiDungKhiHet) {
    try {
      return await gioiHanLuot.dungLuot(req.deviceToken, req.ip)
    } catch (loi) {
      if (loi instanceof LoiApp && loi.code === 'HET_LUOT_AI') Object.assign(loi.them, noiDungKhiHet())
      throw loi
    }
  }

  r.get('/luot', async (req, res, next) => {
    try {
      res.json({ so_luot_con_lai: await gioiHanLuot.conLai(req.deviceToken) })
    } catch (loi) {
      next(loi)
    }
  })

  r.post('/goi-y', kiemTra(soDoGoiY), async (req, res, next) => {
    try {
      const d = req.duLieu
      const ngonNgu = ngonNguCua(req, d.lang)
      const yeuCau = { theVi: d.khau_vi, cheDoAn: d.che_do_an, nganSach: d.ngan_sach, ghiChu: d.ghi_chu, ngonNgu }
      if (!coTieuChi(yeuCau)) {
        throw new LoiApp(400, 'CHUA_CHON_TIEU_CHI', 'Chọn ít nhất một tiêu chí') // U006 2a, không trừ lượt
      }
      const dsMon = await dichVuMenu.layTatCaMon()
      const luuY = LUU_Y_DI_UNG[ngonNgu]
      const soLuotConLai = await truLuot(req, () => ({
        goi_y: goiYRaApi(goiYDuPhong(dsMon, yeuCau)),
        du_phong: true,
        luu_y_di_ung: luuY,
      }))
      const kq = await goiYMon(yeuCau, { dsMon, goiAI: nhaCungCap.goiYMon, ghiLog })
      res.json({ goi_y: goiYRaApi(kq.goiY), du_phong: kq.duPhong, so_luot_con_lai: soLuotConLai, luu_y_di_ung: luuY })
    } catch (loi) {
      next(loi)
    }
  })

  r.post('/hoi-dap', kiemTra(soDoHoiDap), async (req, res, next) => {
    try {
      const { ma_mon: maMon, cau_hoi: cauHoi, lang } = req.duLieu
      const ngonNgu = ngonNguCua(req, lang)
      // Chỉ hỏi được về món đang có trong thực đơn (đang Hiện; món Hết vẫn hỏi được).
      const mon = (await dichVuMenu.layTatCaMon()).find((m) => m.maMon === maMon && m.hienThi === 'Hien')
      if (!mon) throw new LoiApp(404, 'KHONG_TIM_THAY_MON', 'Món không có trong thực đơn')

      const luuY = LUU_Y_DI_UNG[ngonNgu]
      // Câu hỏi dị ứng trả lời cố định, không gọi AI → không trừ lượt.
      const soLuotConLai = laCauHoiDiUng(cauHoi)
        ? await gioiHanLuot.conLai(req.deviceToken)
        : await truLuot(req, () => ({ tra_loi: thongTinCoSan(mon, ngonNgu), loai: 'het-luot', luu_y_di_ung: luuY }))
      const kq = await traLoiCauHoi(cauHoi, mon, ngonNgu, { hoiAI: nhaCungCap.hoiDap, ghiLog })
      res.json({ tra_loi: kq.traLoi, loai: kq.loai, so_luot_con_lai: soLuotConLai, luu_y_di_ung: luuY })
    } catch (loi) {
      next(loi)
    }
  })

  return r
}
