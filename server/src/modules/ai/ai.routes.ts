import { Router } from 'express';

/**
 * Module của Người B: Gợi ý và hỏi đáp món ăn bằng AI (B-08).
 */
export const aiRouter = Router();

aiRouter.all('*', (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'B-08: Module AI chưa cài đặt.' });
});
