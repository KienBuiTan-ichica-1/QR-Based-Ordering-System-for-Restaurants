import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { bepService } from './bep.service';

const tabQuerySchema = z.object({
  tab: z.enum(['dang-xu-ly', 'vua-xong']).default('dang-xu-ly'),
});

const idParamSchema = z.coerce.number().int().positive();

const updateTrangThaiBodySchema = z.object({
  trang_thai: z.enum(['Đang làm', 'Xong']),
});

const huyMonBodySchema = z.object({
  ly_do: z
    .string()
    .trim()
    .min(1, 'Lý do huỷ không được để trống.')
    .max(255, 'Lý do huỷ tối đa 255 ký tự.'),
});

const updateTinhTrangBodySchema = z.object({
  tinh_trang: z.enum(['Còn', 'Hết']),
});

function parseIdParam(rawId: unknown, label: string): number {
  const parsed = idParamSchema.safeParse(rawId);
  if (!parsed.success) {
    throw new AppError(400, 'INVALID_ID', `${label} không hợp lệ.`);
  }
  return parsed.data;
}

export class BepController {
  async getMonList(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = tabQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw new AppError(400, 'INVALID_QUERY', 'Tham số tab chỉ nhận dang-xu-ly hoặc vua-xong.');
      }

      const data = await bepService.getMonList(parsed.data.tab);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async updateMonTrangThai(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maMtd = parseIdParam(req.params.id, 'Mã món trong đơn');
      const parsed = updateTrangThaiBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Trạng thái chỉ nhận "Đang làm" hoặc "Xong".',
        );
      }

      const result = await bepService.updateMonTrangThai(maMtd, parsed.data.trang_thai);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async huyMonTrongDon(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maMtd = parseIdParam(req.params.id, 'Mã món trong đơn');
      const parsed = huyMonBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const message = parsed.error.issues[0]?.message ?? 'Lý do huỷ không hợp lệ.';
        throw new AppError(400, 'VALIDATION_ERROR', message);
      }

      const nguoiHuy = req.staff!.ma_tai_khoan;
      const result = await bepService.huyMonTrongDon(maMtd, nguoiHuy, parsed.data.ly_do);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async updateMonTinhTrang(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maMon = parseIdParam(req.params.id, 'Mã món');
      const parsed = updateTinhTrangBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Tình trạng chỉ nhận "Còn" hoặc "Hết".');
      }

      const result = await bepService.updateMonTinhTrang(maMon, parsed.data.tinh_trang);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  async getThucDon(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await bepService.getThucDonForBep();
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
}

export const bepController = new BepController();
