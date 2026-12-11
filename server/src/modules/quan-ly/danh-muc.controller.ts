import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { danhMucService } from './danh-muc.service';

const categoryBodySchema = z.object({
  ten_viet: z.string().trim().min(1, 'Tên danh mục tiếng Việt là bắt buộc').max(100),
  ten_anh: z.string().trim().max(100).nullable().optional(),
});

function parseIdParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Mã danh mục không hợp lệ.');
  }
  return id;
}

export const danhMucController = {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await danhMucService.list();
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = categoryBodySchema.parse(req.body);
      const created = await danhMucService.create(body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const body = categoryBodySchema.parse(req.body);
      const updated = await danhMucService.update(id, body);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      await danhMucService.remove(id);
      res.status(200).json({ message: 'Đã xoá danh mục thành công.' });
    } catch (err) {
      next(err);
    }
  },
};
