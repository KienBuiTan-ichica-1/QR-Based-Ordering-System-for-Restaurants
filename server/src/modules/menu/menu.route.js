// B-02: GET /api/menu?ban={ma_ban}&lang=vi|en — thực đơn cho màn M01 (PA3 6.2).
//   - lang: không gửi thì dùng ngôn ngữ đã lưu của thiết bị (THIET_BI.ngon_ngu), mặc định 'vi'.
//   - ban: mã bàn trên QR. Có gửi mà bàn không tồn tại hoặc "Ngừng sử dụng" → 404 BAN_KHONG_HOP_LE.
//     Không gửi thì vẫn trả thực đơn (để xem thử, và để M04/M05 dùng lại).
import { Router } from 'express'
import { z } from 'zod'
import { kiemTra, LoiApp } from '../../middleware/loi.js'
import { NGON_NGU, ngonNguCua } from '../thiet-bi/thietBi.route.js'

const soDoTruyVan = z.object({
  lang: z.enum(NGON_NGU).optional(),
  ban: z.coerce.number().int().positive().optional(), // query luôn là chuỗi → coerce sang số
})

export function taoRouteMenu(dichVuMenu, khoBan) {
  const r = Router()
  r.get('/', kiemTra(soDoTruyVan, 'query'), async (req, res, next) => {
    try {
      const { lang, ban } = req.duLieu
      if (ban !== undefined && !(await khoBan.hopLe(ban))) {
        throw new LoiApp(404, 'BAN_KHONG_HOP_LE', 'Mã bàn không hợp lệ hoặc bàn ngừng sử dụng')
      }
      res.json(await dichVuMenu.layThucDon(ngonNguCua(req, lang)))
    } catch (loi) {
      next(loi)
    }
  })
  return r
}
