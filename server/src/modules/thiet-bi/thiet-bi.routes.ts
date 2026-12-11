import { Router } from 'express';
import { z } from 'zod';
import { kiemTraOrigin } from '../../middlewares/kiem-tra-origin';
import { ganThietBi } from '../../middlewares/thiet-bi';
import { asyncHandler } from '../../utils/async-handler';
import { soDoNgonNgu } from './ngon-ngu';
import { taoKhoThietBi, type KhoThietBi } from './thiet-bi.repository';

/**
 * Module của Người B: Thiết bị khách và ngôn ngữ (B-01, B-02).
 *
 *   PUT /api/thiet-bi/ngon-ngu   { "ngon_ngu": "en" }  → 204
 *
 * Lưu vào cột THIET_BI.ngon_ngu. Các API khác (menu, AI) không có ?lang= thì dùng giá trị này.
 */
const soDoDoiNgonNgu = z.object({ ngon_ngu: soDoNgonNgu });

export function taoRouterThietBi(kho: KhoThietBi = taoKhoThietBi(), nguonChoPhep?: string[]) {
  const r = Router();
  r.use(kiemTraOrigin(nguonChoPhep));
  r.use(ganThietBi(kho));

  r.put(
    '/ngon-ngu',
    asyncHandler(async (req, res) => {
      const { ngon_ngu } = soDoDoiNgonNgu.parse(req.body); // sai → ZodError → 400 VALIDATION_ERROR
      await kho.datNgonNgu(req.deviceToken!, ngon_ngu);
      res.status(204).end();
    }),
  );
  return r;
}

export const thietBiRouter = taoRouterThietBi();
