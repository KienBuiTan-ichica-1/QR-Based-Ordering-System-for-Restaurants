import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

/**
 * B-01: KIỂM TRA ORIGIN cho các yêu cầu GHI của khách (POST/PUT/PATCH/DELETE).
 *
 * Nhân viên đã có CSRF token (middlewares/csrf.ts). Khách không đăng nhập nên dùng cách nhẹ hơn:
 * trình duyệt luôn gắn header Origin vào yêu cầu ghi, và trang web lạ không giả được header này.
 * Cùng với cookie SameSite=Lax, đây là lớp chống CSRF thứ hai cho cookie device_token.
 *
 * GET/HEAD/OPTIONS chỉ đọc nên cho qua.
 */
const CHI_DOC = new Set(['GET', 'HEAD', 'OPTIONS']);

export function kiemTraOrigin(nguonChoPhep: string[] = [env.CLIENT_URL]): RequestHandler {
  const choPhep = new Set(nguonChoPhep);
  return (req, _res, next) => {
    if (CHI_DOC.has(req.method)) return next();
    const origin = req.get('origin');
    // Không có Origin (vd gọi bằng curl) hoặc Origin lạ → chặn.
    if (!origin || !choPhep.has(origin)) {
      return next(new AppError(403, 'SAI_NGUON', 'Yêu cầu không đến từ trang gọi món.'));
    }
    next();
  };
}
