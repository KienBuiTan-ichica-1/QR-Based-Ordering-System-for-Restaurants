import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import { hoaDonService } from './hoa-don.service';

const DEVICE_COOKIE_NAME = 'device_token';

const idParamSchema = z.coerce.number().int().positive();

const chotPhienBodySchema = z.object({
  xac_nhan: z.literal(true, {
    errorMap: () => ({ message: 'Cần xác nhận cảnh báo chốt đơn (xac_nhan: true).' }),
  }),
});

const hinhThucBodySchema = z.object({
  hinh_thuc: z.enum(['Tiền mặt', 'Chuyển khoản']),
});

const reopenBodySchema = z.object({
  xac_nhan_canh_bao: z.boolean().optional(),
});

function parseIdParam(rawId: unknown, label: string): number {
  const parsed = idParamSchema.safeParse(rawId);
  if (!parsed.success) {
    throw new AppError(400, 'INVALID_ID', `${label} không hợp lệ.`);
  }
  return parsed.data;
}

function requireDeviceToken(req: Request): string {
  const token = req.cookies?.[DEVICE_COOKIE_NAME] as string | undefined;
  if (!token || typeof token !== 'string' || !token.trim()) {
    throw new AppError(403, 'MISSING_DEVICE_TOKEN', 'Thiếu định danh thiết bị khách.');
  }
  return token;
}

/**
 * Kiểm tra header Origin cho các thao tác ghi của khách (PA3 mục 6.1, N3).
 */
export function verifyCustomerOrigin(req: Request, _res: Response, next: NextFunction): void {
  const origin = req.get('origin');
  if (origin && origin !== env.CLIENT_URL) {
    next(new AppError(403, 'ORIGIN_MISMATCH', 'Nguồn yêu cầu (Origin) không hợp lệ.'));
    return;
  }
  next();
}

export class HoaDonController {
  // --- Phía khách ---

  async getTamTinh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deviceToken = requireDeviceToken(req);
      const data = await hoaDonService.getTamTinh(deviceToken);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async chotPhien(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deviceToken = requireDeviceToken(req);
      const parsed = chotPhienBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const message =
          parsed.error.issues[0]?.message ?? 'Cần xác nhận chốt đơn (xac_nhan: true).';
        throw new AppError(400, 'VALIDATION_ERROR', message);
      }

      const data = await hoaDonService.chotPhien(deviceToken);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }

  async selectCustomerPaymentMethod(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const deviceToken = requireDeviceToken(req);
      const maHoaDon = parseIdParam(req.params.id, 'Mã hoá đơn');
      const parsed = hinhThucBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Hình thức thanh toán chỉ nhận "Tiền mặt" hoặc "Chuyển khoản".',
        );
      }

      const data = await hoaDonService.selectCustomerPaymentMethod(
        deviceToken,
        maHoaDon,
        parsed.data.hinh_thuc,
      );
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async reportTransfer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deviceToken = requireDeviceToken(req);
      const maHoaDon = parseIdParam(req.params.id, 'Mã hoá đơn');
      const data = await hoaDonService.reportTransfer(deviceToken, maHoaDon);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async getHoaDonForCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deviceToken = requireDeviceToken(req);
      const maHoaDon = parseIdParam(req.params.id, 'Mã hoá đơn');
      const data = await hoaDonService.getHoaDonForCustomer(deviceToken, maHoaDon);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  // --- Phía thu ngân ---

  async getPendingHoaDonByBan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maBan = parseIdParam(req.params.id, 'Mã bàn');
      const data = await hoaDonService.getPendingHoaDonByBan(maBan);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async updateCashierPaymentMethod(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const maHoaDon = parseIdParam(req.params.id, 'Mã hoá đơn');
      const parsed = hinhThucBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          'Hình thức thanh toán chỉ nhận "Tiền mặt" hoặc "Chuyển khoản".',
        );
      }

      const data = await hoaDonService.updateCashierPaymentMethod(maHoaDon, parsed.data.hinh_thuc);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async confirmPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maHoaDon = parseIdParam(req.params.id, 'Mã hoá đơn');
      const nguoiXacNhan = req.staff!.ma_tai_khoan;
      const data = await hoaDonService.confirmPayment(maHoaDon, nguoiXacNhan);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  async reopenSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const maPhien = parseIdParam(req.params.id, 'Mã phiên');
      const parsed = reopenBodySchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        throw new AppError(400, 'VALIDATION_ERROR', 'Dữ liệu mở lại phiên không hợp lệ.');
      }

      const data = await hoaDonService.reopenSession(maPhien, parsed.data.xac_nhan_canh_bao);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }
}

export const hoaDonController = new HoaDonController();
