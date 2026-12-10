import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';
import { CSRF_COOKIE_NAME } from './auth';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Middleware C-02: chống CSRF (double-submit cookie pattern) cho thao tác ghi của nhân viên (N3).
 * Frontend đọc cookie `csrf_token` và gửi lên trong header `X-CSRF-Token`.
 */
export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.get('x-csrf-token');

  if (!cookieToken || !headerToken) {
    next(new AppError(403, 'CSRF_INVALID', 'Thiếu mã xác thực chống giả mạo (CSRF).'));
    return;
  }

  const bufA = Buffer.from(cookieToken);
  const bufB = Buffer.from(headerToken);

  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    next(new AppError(403, 'CSRF_INVALID', 'Mã xác thực chống giả mạo (CSRF) không hợp lệ.'));
    return;
  }

  next();
}
