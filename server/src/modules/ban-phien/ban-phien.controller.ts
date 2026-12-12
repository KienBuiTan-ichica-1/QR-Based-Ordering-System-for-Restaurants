import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  buildDeviceCookieOptions,
  DEVICE_COOKIE_NAME,
} from '../../middlewares/customerAuth';
import { AppError } from '../../utils/errors';
import { banPhienService } from './ban-phien.service';

const joinPhienBodySchema = z.object({
  ma_ban: z.coerce.number().int().positive('Mã bàn không hợp lệ.'),
  ma_truy_cap: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Mã truy cập phải gồm đúng 6 chữ số.'),
});

export class BanPhienController {
  async joinPhien(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = joinPhienBodySchema.safeParse(req.body);
      if (!parsed.success) {
        const message = parsed.error.issues[0]?.message ?? 'Dữ liệu vào bàn không hợp lệ.';
        throw new AppError(400, 'VALIDATION_ERROR', message);
      }

      let deviceToken = req.cookies?.[DEVICE_COOKIE_NAME] as string | undefined;
      if (!deviceToken || typeof deviceToken !== 'string' || !deviceToken.trim()) {
        deviceToken = crypto.randomBytes(32).toString('hex');
        res.cookie(DEVICE_COOKIE_NAME, deviceToken, buildDeviceCookieOptions());
      }

      const result = await banPhienService.joinPhien(
        deviceToken,
        parsed.data.ma_ban,
        parsed.data.ma_truy_cap,
      );

      res.status(result.status).json(result.body);
    } catch (err) {
      next(err);
    }
  }

  async openTable(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idParsed = z.coerce.number().int().positive().safeParse(req.params.id);
      if (!idParsed.success) {
        throw new AppError(400, 'INVALID_ID', 'Mã bàn không hợp lệ.');
      }

      const data = await banPhienService.openTable(idParsed.data);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  }
}

export const banPhienController = new BanPhienController();
