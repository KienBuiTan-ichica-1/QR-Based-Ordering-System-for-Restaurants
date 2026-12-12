import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { hoaDonService } from './hoa-don.service';

const chotPhienBodySchema = z.object({
  xac_nhan: z.literal(true, {
    errorMap: () => ({ message: 'Cần xác nhận cảnh báo chốt đơn (xac_nhan: true).' }),
  }),
});

export class HoaDonController {
  async chotPhien(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = chotPhienBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const message =
          parsed.error.issues[0]?.message ?? 'Cần xác nhận chốt đơn (xac_nhan: true).';
        throw new AppError(400, 'VALIDATION_ERROR', message);
      }

      const maPhien = req.customerSession!.ma_phien;
      const data = await hoaDonService.chotPhien(maPhien);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }

  async confirmPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idParsed = z.coerce.number().int().positive().safeParse(req.params.id);
      if (!idParsed.success) {
        throw new AppError(400, 'INVALID_ID', 'Mã hoá đơn không hợp lệ.');
      }

      const nguoiXacNhan = req.staff!.ma_tai_khoan;
      const data = await hoaDonService.confirmPayment(idParsed.data, nguoiXacNhan);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
}

export const hoaDonController = new HoaDonController();
