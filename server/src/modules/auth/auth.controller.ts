import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import {
  buildCookieOptions,
  CSRF_COOKIE_NAME,
  generateRandomToken,
  SESSION_COOKIE_NAME,
} from '../../middlewares/auth';
import { AppError } from '../../utils/errors';
import { authService } from './auth.service';

const loginSchema = z.object({
  ten_dang_nhap: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập').max(50),
  mat_khau: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
});

const changePasswordSchema = z.object({
  mat_khau_cu: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128),
  mat_khau_moi: z
    .string()
    .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
    .max(128, 'Mật khẩu tối đa 128 ký tự'),
});

export const authController = {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { ten_dang_nhap, mat_khau } = loginSchema.parse(req.body);
      const { maSession, csrfToken, user } = await authService.login(ten_dang_nhap, mat_khau);

      res.cookie(SESSION_COOKIE_NAME, maSession, buildCookieOptions(true));
      res.cookie(CSRF_COOKIE_NAME, csrfToken, buildCookieOptions(false));

      res.status(200).json({
        ...user,
        csrf_token: csrfToken,
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.staff?.ma_session) {
        await authService.logout(req.staff.ma_session);
      }
      res.clearCookie(SESSION_COOKIE_NAME, buildCookieOptions(true));
      res.clearCookie(CSRF_COOKIE_NAME, buildCookieOptions(false));
      res.status(200).json({ message: 'Đã đăng xuất thành công.' });
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.staff) {
        throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tiếp tục.');
      }
      const { mat_khau_cu, mat_khau_moi } = changePasswordSchema.parse(req.body);
      await authService.changePassword(req.staff.ma_tai_khoan, mat_khau_cu, mat_khau_moi);

      res.status(200).json({ message: 'Đổi mật khẩu thành công.' });
    } catch (err) {
      next(err);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.staff) {
        throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tiếp tục.');
      }
      let csrfToken = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
      if (!csrfToken) {
        csrfToken = generateRandomToken(24);
        res.cookie(CSRF_COOKIE_NAME, csrfToken, buildCookieOptions(false));
      }

      res.status(200).json({
        ma_tai_khoan: req.staff.ma_tai_khoan,
        ten_dang_nhap: req.staff.ten_dang_nhap,
        ho_ten: req.staff.ho_ten,
        vai_tro: req.staff.vai_tro,
        can_doi_mat_khau: req.staff.can_doi_mat_khau,
        csrf_token: csrfToken,
      });
    } catch (err) {
      next(err);
    }
  },
};
