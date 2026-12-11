import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { nhanVienService } from './nhan-vien.service';

const createStaffSchema = z.object({
  ten_dang_nhap: z
    .string()
    .trim()
    .min(3, 'Tên đăng nhập tối thiểu 3 ký tự')
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Tên đăng nhập chỉ gồm chữ cái, số và ký tự . _ -'),
  ho_ten: z.string().trim().min(2, 'Vui lòng nhập họ tên nhân viên').max(100),
  mat_khau: z.string().min(8, 'Mật khẩu ban đầu phải có ít nhất 8 ký tự').max(128),
  vai_tro: z.enum(['bếp', 'thu ngân', 'quản lý']),
});

const roleSchema = z.object({
  vai_tro: z.enum(['bếp', 'thu ngân', 'quản lý']),
});

const resetPasswordSchema = z.object({
  mat_khau_moi: z.string().min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự').max(128),
});

function parseIdParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Mã tài khoản không hợp lệ.');
  }
  return id;
}

export const nhanVienController = {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await nhanVienService.list();
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = createStaffSchema.parse(req.body);
      const created = await nhanVienService.create(body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  },

  async lock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const updated = await nhanVienService.lock(id);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async unlock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const updated = await nhanVienService.unlock(id);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async changeRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const { vai_tro } = roleSchema.parse(req.body);
      const updated = await nhanVienService.changeRole(id, vai_tro);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const { mat_khau_moi } = resetPasswordSchema.parse(req.body);
      const updated = await nhanVienService.resetPassword(id, mat_khau_moi);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },
};
