import pino from 'pino';
import { env } from '../config/env';

/**
 * Logger lỗi dùng chung (N9).
 * Tuyệt đối không ghi mật khẩu, cookie hay nội dung câu hỏi AI (N10).
 */
export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.cookie',
      'req.headers.authorization',
      'body.mat_khau',
      'body.mat_khau_cu',
      'body.mat_khau_moi',
      'body.cau_hoi',
      'body.ghi_chu',
    ],
    censor: '[REDACTED]',
  },
});
