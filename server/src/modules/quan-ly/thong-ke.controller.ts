import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { thongKeService } from './thong-ke.service';

const querySchema = z.object({
  ky: z.enum(['ngay', 'tuan', 'thang']).optional(),
  tu_ngay: z.string().trim().min(1).optional(),
  den_ngay: z.string().trim().min(1).optional(),
});

export const thongKeController = {
  async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = querySchema.parse({
        ky: typeof req.query.ky === 'string' && req.query.ky ? req.query.ky : undefined,
        tu_ngay:
          typeof req.query.tu_ngay === 'string' && req.query.tu_ngay
            ? req.query.tu_ngay
            : undefined,
        den_ngay:
          typeof req.query.den_ngay === 'string' && req.query.den_ngay
            ? req.query.den_ngay
            : undefined,
      });

      const result = await thongKeService.getStatistics(parsed);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};
