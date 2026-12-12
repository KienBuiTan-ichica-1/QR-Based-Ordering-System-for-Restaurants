import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { donService } from './don.service';

const MAX_ITEMS_PER_ORDER = 20;

const donItemSchema = z.object({
  ma_mon: z.coerce.number().int().positive('Mã món phải là số nguyên dương.'),
  so_luong: z.coerce.number().int().min(1, 'Số lượng mỗi món phải lớn hơn hoặc bằng 1.'),
  ghi_chu: z
    .string()
    .max(200, 'Ghi chú tối đa 200 ký tự.')
    .nullable()
    .optional(),
  gia_khach_thay: z.coerce.number().min(0, 'Giá món không hợp lệ.'),
});

const createDonBodySchema = z.object({
  ma_yeu_cau: z
    .string()
    .trim()
    .min(1, 'Thiếu mã yêu cầu chống gửi trùng (ma_yeu_cau).')
    .max(100, 'Mã yêu cầu tối đa 100 ký tự.'),
  items: z
    .array(donItemSchema)
    .min(1, 'Đơn hàng phải có ít nhất 1 món.'),
});

export class DonController {
  async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createDonBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const message = parsed.error.issues[0]?.message ?? 'Dữ liệu đơn hàng không hợp lệ.';
        throw new AppError(400, 'VALIDATION_ERROR', message, {
          issues: parsed.error.issues,
        });
      }

      // Quy tắc nghiệp vụ B4: tối đa 20 dòng món mỗi đơn -> 422 Unprocessable Entity
      if (parsed.data.items.length > MAX_ITEMS_PER_ORDER) {
        throw new AppError(
          422,
          'MAX_ITEMS_EXCEEDED',
          `Mỗi đơn chỉ được tối đa ${MAX_ITEMS_PER_ORDER} dòng món.`,
        );
      }

      const session = req.customerSession!;
      const result = await donService.createOrder({
        ma_phien: session.ma_phien,
        device_token: session.device_token,
        ma_yeu_cau: parsed.data.ma_yeu_cau,
        items: parsed.data.items,
      });

      res.status(result.reused ? 200 : 201).json(result.order);
    } catch (err) {
      next(err);
    }
  }
}

export const donController = new DonController();
