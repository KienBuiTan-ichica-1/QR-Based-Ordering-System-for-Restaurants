import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { monService } from './mon.service';

const dishBodySchema = z.object({
  ten_viet: z.string().trim().min(1, 'Tên món tiếng Việt là bắt buộc').max(150),
  ten_anh: z.string().trim().max(150).nullable().optional(),
  mo_ta_viet: z.string().trim().max(2000).nullable().optional(),
  mo_ta_anh: z.string().trim().max(2000).nullable().optional(),
  nguyen_lieu_viet: z.string().trim().max(255).nullable().optional(),
  nguyen_lieu_anh: z.string().trim().max(255).nullable().optional(),
  hinh_anh: z.string().trim().max(255).nullable().optional(),
  gia: z.coerce.number().int('Giá phải là số nguyên VNĐ').positive('Giá món phải lớn hơn 0'),
  ma_danh_muc: z.coerce.number().int().positive('Vui lòng chọn danh mục'),
  muc_cay: z.coerce.number().int().min(0).max(3).default(0),
  che_do_an: z.string().trim().max(50).nullable().optional(),
  tinh_trang: z.enum(['Còn', 'Hết']).default('Còn'),
  hien_thi: z.enum(['Hiện', 'Ẩn']).default('Hiện'),
  the_vi_ids: z.array(z.coerce.number().int().positive()).default([]),
});

const visibilitySchema = z.object({
  hien_thi: z.enum(['Hiện', 'Ẩn']),
});

const availabilitySchema = z.object({
  tinh_trang: z.enum(['Còn', 'Hết']),
});

function parseIdParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Mã món không hợp lệ.');
  }
  return id;
}

export const monController = {
  async listTasteTags(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await monService.listTasteTags();
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = typeof req.query.q === 'string' && req.query.q.trim() ? req.query.q.trim() : undefined;
      const maDanhMucRaw = req.query.ma_danh_muc ? Number(req.query.ma_danh_muc) : undefined;
      const ma_danh_muc =
        maDanhMucRaw && Number.isInteger(maDanhMucRaw) && maDanhMucRaw > 0
          ? maDanhMucRaw
          : undefined;
      const hien_thi =
        req.query.hien_thi === 'Hiện' || req.query.hien_thi === 'Ẩn'
          ? req.query.hien_thi
          : undefined;
      const tinh_trang =
        req.query.tinh_trang === 'Còn' || req.query.tinh_trang === 'Hết'
          ? req.query.tinh_trang
          : undefined;

      const items = await monService.list({ q, ma_danh_muc, hien_thi, tinh_trang });
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = dishBodySchema.parse(req.body);
      const { dish, warning } = await monService.create(body);
      res.status(201).json({ ...dish, ...(warning ? { canh_bao: warning } : {}) });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const body = dishBodySchema.parse(req.body);
      const { dish, warning } = await monService.update(id, body);
      res.status(200).json({ ...dish, ...(warning ? { canh_bao: warning } : {}) });
    } catch (err) {
      next(err);
    }
  },

  async setVisibility(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const { hien_thi } = visibilitySchema.parse(req.body);
      const updated = await monService.setVisibility(id, hien_thi);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async setAvailability(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const { tinh_trang } = availabilitySchema.parse(req.body);
      const updated = await monService.setAvailability(id, tinh_trang);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      await monService.remove(id);
      res.status(200).json({ message: 'Đã xoá món ăn thành công.' });
    } catch (err) {
      next(err);
    }
  },

  async uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(400, 'MISSING_FILE', 'Vui lòng chọn tệp ảnh để tải lên.');
      }
      res.status(201).json({
        hinh_anh: `/uploads/mon/${req.file.filename}`,
      });
    } catch (err) {
      next(err);
    }
  },
};
