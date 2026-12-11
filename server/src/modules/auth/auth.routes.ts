import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../../config/env';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { authController } from './auth.controller';

export const authRouter = Router();

// Giới hạn tần suất đăng nhập theo IP (N3), bổ sung cho lớp khoá 5 lần sai theo tài khoản (E6)
const loginIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 30,
  skip: () => env.NODE_ENV === 'test',
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'TOO_MANY_LOGIN_REQUESTS',
    message: 'Quá nhiều yêu cầu đăng nhập từ địa chỉ mạng này. Vui lòng thử lại sau ít phút.',
  },
});

// Công khai (PA3 mục 6.3)
authRouter.post('/dang-nhap', loginIpLimiter, authController.login);

// Mọi nhân viên đã đăng nhập
authRouter.get('/me', requireStaffAuth, authController.me);
authRouter.post('/dang-xuat', requireStaffAuth, verifyCsrf, authController.logout);
authRouter.post('/doi-mat-khau', requireStaffAuth, verifyCsrf, authController.changePassword);
