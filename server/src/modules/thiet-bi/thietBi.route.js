// B-02: PUT /api/thiet-bi/ngon-ngu — khách đổi ngôn ngữ VI/EN (PA3 6.2, B8).
//
// Gửi { "ngon_ngu": "en" } → lưu vào cột THIET_BI.ngon_ngu của thiết bị → 204.
// Các API khác (menu, AI) không có ?lang= thì dùng giá trị đã lưu này (xem ngonNguCua).
import { Router } from 'express'
import { z } from 'zod'
import { kiemTra } from '../../middleware/loi.js'

export const NGON_NGU = ['vi', 'en']

const soDoDoiNgonNgu = z.object({ ngon_ngu: z.enum(NGON_NGU) })

/**
 * Ngôn ngữ của yêu cầu hiện tại: ?lang= (hoặc trường lang trong body) → giá trị đã lưu → 'vi'.
 * req.ngonNguDaLuu do middleware ganThietBi gắn vào.
 */
export const ngonNguCua = (req, lang) => lang || req.ngonNguDaLuu || 'vi'

export function taoRouteThietBi(khoThietBi) {
  const r = Router()
  // Controller: chỉ đọc dữ liệu đã kiểm tra, gọi repository, trả lời — không chứa SQL.
  r.put('/ngon-ngu', kiemTra(soDoDoiNgonNgu), async (req, res, next) => {
    try {
      await khoThietBi.datNgonNgu(req.deviceToken, req.duLieu.ngon_ngu)
      res.status(204).end()
    } catch (loi) {
      next(loi)
    }
  })
  return r
}
