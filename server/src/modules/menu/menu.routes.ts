import { Router } from 'express';
import { z } from 'zod';
import { ganThietBi } from '../../middlewares/thiet-bi';
import { asyncHandler } from '../../utils/async-handler';
import { AppError } from '../../utils/errors';
import { ngonNguCua, soDoNgonNgu } from '../thiet-bi/ngon-ngu';
import type { KhoThietBi } from '../thiet-bi/thiet-bi.repository';
import { taoKhoMenu } from './menu.repository';
import { taoDichVuMenu, type DichVuMenu } from './menu.service';

/**
 * Module của Người B: Thực đơn phía khách (B-02, màn M01; PA3 6.2).
 *
 *   GET /api/menu?ban={ma_qr hoặc ma_ban}&lang=vi|en
 *     → { danh_muc: [{ ma_danh_muc, ten }], mon: [{ ma_mon, ten, mo_ta, nguyen_lieu, hinh_anh,
 *         gia, ma_danh_muc, the_vi[], muc_cay, che_do_an, tinh_trang }] }
 *
 *   - lang: không gửi thì dùng ngôn ngữ đã lưu của thiết bị, mặc định 'vi'.
 *   - ban: chuỗi trên URL khách quét (/ban/:maQr). Bàn không có hoặc "Ngừng sử dụng"
 *     → 404 BAN_KHONG_HOP_LE. Không gửi thì vẫn trả thực đơn (M04/M05 dùng lại).
 */
const soDoTruyVan = z.object({
  lang: soDoNgonNgu.optional(),
  ban: z.string().trim().min(1).max(64).optional(),
});

export function taoRouterMenu(dichVu: DichVuMenu = taoDichVuMenu(taoKhoMenu()), khoThietBi?: KhoThietBi) {
  const r = Router();
  r.use(ganThietBi(khoThietBi));

  r.get(
    '/',
    asyncHandler(async (req, res) => {
      const { lang, ban } = soDoTruyVan.parse(req.query);
      if (ban !== undefined && !(await dichVu.banHopLe(ban))) {
        throw new AppError(404, 'BAN_KHONG_HOP_LE', 'Mã QR không hợp lệ hoặc bàn đang ngừng sử dụng.');
      }
      res.json(await dichVu.layThucDon(ngonNguCua(req, lang)));
    }),
  );
  return r;
}

export const menuRouter = taoRouterMenu();
