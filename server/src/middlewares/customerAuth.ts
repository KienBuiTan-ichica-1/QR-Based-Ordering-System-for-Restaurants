import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { getDb } from '../db/knex';
import type { CustomerSessionContext, PhienStatus } from '../types/express';
import { AppError } from '../utils/errors';

export const DEVICE_COOKIE_NAME = 'device_token';

/**
 * Thuộc tính cookie chuẩn cho `device_token` (PA3 mục 6.1, N3):
 * - HttpOnly: true
 * - SameSite: 'lax'
 */
export function buildDeviceCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.COOKIE_SECURE,
    path: '/',
  };
}

function normalizeOrigin(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).origin;
  } catch {
    return null;
  }
}

/**
 * Kiểm tra header `Origin` (hoặc fallback `Referer`) khớp với `CLIENT_URL`
 * ở các API thao tác ghi của khách (PA3 mục 6.1, N3).
 * Nếu có Origin/Referer lạ -> trả HTTP 403.
 */
export function verifyCustomerOrigin(req: Request, _res: Response, next: NextFunction): void {
  const allowedOrigin = normalizeOrigin(env.CLIENT_URL) ?? env.CLIENT_URL;
  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  if (originHeader) {
    const reqOrigin = normalizeOrigin(originHeader);
    if (!reqOrigin || reqOrigin !== allowedOrigin) {
      next(new AppError(403, 'ORIGIN_MISMATCH', 'Nguồn yêu cầu (Origin) không hợp lệ.'));
      return;
    }
    next();
    return;
  }

  if (refererHeader) {
    const refOrigin = normalizeOrigin(refererHeader);
    if (!refOrigin || refOrigin !== allowedOrigin) {
      next(new AppError(403, 'ORIGIN_MISMATCH', 'Nguồn yêu cầu (Referer) không hợp lệ.'));
      return;
    }
  }

  next();
}

/**
 * Yêu cầu có cookie `device_token` hợp lệ trên request.
 */
export function requireDeviceToken(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[DEVICE_COOKIE_NAME] as string | undefined;
  if (!token || typeof token !== 'string' || !token.trim()) {
    next(new AppError(403, 'MISSING_DEVICE_TOKEN', 'Thiếu định danh thiết bị khách.'));
    return;
  }
  req.deviceToken = token;
  next();
}

/**
 * Kiểm tra thiết bị khách có bản ghi `PHIEN_TOKEN` với `con_hieu_luc = true`
 * và `PHIEN.trang_thai` nằm trong danh sách trạng thái cho phép (A5, A7, N3).
 * Ví dụ: `POST /api/don` chỉ cho phép `['Đang phục vụ']`, chặn hoàn toàn nếu phiên Đã chốt / Đã đóng.
 */
export function requireCustomerSession(
  allowedStatuses: PhienStatus[] = ['Đang phục vụ'],
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = req.cookies?.[DEVICE_COOKIE_NAME] as string | undefined;
      if (!token || typeof token !== 'string' || !token.trim()) {
        throw new AppError(403, 'MISSING_DEVICE_TOKEN', 'Thiếu định danh thiết bị khách.');
      }

      const db = getDb();
      const session = await db('phien_token as pt')
        .join('phien as p', 'p.ma_phien', 'pt.ma_phien')
        .join('ban as b', 'b.ma_ban', 'p.ma_ban')
        .select<Omit<CustomerSessionContext, 'device_token'>>(
          'p.ma_phien',
          'p.ma_ban',
          'b.ten_ban',
          'p.trang_thai',
        )
        .where('pt.device_token', token)
        .andWhere('pt.con_hieu_luc', true)
        .orderBy('pt.thoi_gian_cap', 'desc')
        .first();

      if (!session) {
        throw new AppError(
          403,
          'NOT_IN_SESSION',
          'Thiết bị chưa vào bàn hoặc phiên truy cập đã bị thu hồi.',
        );
      }

      if (!allowedStatuses.includes(session.trang_thai)) {
        throw new AppError(
          403,
          'SESSION_STATE_FORBIDDEN',
          session.trang_thai === 'Đã đóng'
            ? 'Phiên phục vụ đã đóng.'
            : 'Phiên đang ở trạng thái không cho phép thao tác này.',
        );
      }

      req.deviceToken = token;
      req.customerSession = {
        device_token: token,
        ...session,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}
