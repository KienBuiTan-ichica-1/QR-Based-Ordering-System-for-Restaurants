import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../utils/errors';
import { banService } from './ban.service';

const tableBodySchema = z.object({
  ten_ban: z.string().trim().min(1, 'Vui lòng nhập tên bàn').max(50),
  khu_vuc: z.string().trim().min(1, 'Vui lòng nhập khu vực').max(50),
});

const bankAccountSchema = z.object({
  ngan_hang: z.string().trim().min(2, 'Vui lòng chọn hoặc nhập ngân hàng').max(100),
  so_tai_khoan: z
    .string()
    .trim()
    .regex(/^[0-9]{6,25}$/, 'Số tài khoản chỉ gồm chữ số (6 đến 25 ký tự)'),
  ten_chu_tai_khoan: z.string().trim().min(2, 'Vui lòng nhập tên chủ tài khoản').max(100),
});

function parseIdParam(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Mã bàn không hợp lệ.');
  }
  return id;
}

export const banController = {
  async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await banService.listTables();
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = tableBodySchema.parse(req.body);
      const created = await banService.createTable(body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const body = tableBodySchema.parse(req.body);
      const updated = await banService.updateTable(id, body);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const result = await banService.removeTable(id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async downloadQr(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const { buffer, filename } = await banService.generateQrPng(id);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.status(200).send(buffer);
    } catch (err) {
      next(err);
    }
  },

  async regenerateQr(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseIdParam(req.params.id);
      const updated = await banService.regenerateQr(id);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  },

  async getBankAccount(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const account = await banService.getReceivingBankAccount();
      res.status(200).json({ tai_khoan: account });
    } catch (err) {
      next(err);
    }
  },

  async saveBankAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = bankAccountSchema.parse(req.body);
      const saved = await banService.saveReceivingBankAccount(body);
      res.status(200).json({ tai_khoan: saved });
    } catch (err) {
      next(err);
    }
  },
};
