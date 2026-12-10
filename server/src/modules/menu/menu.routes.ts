import { Router } from 'express';

/**
 * Module của Người B: Thực đơn phía khách (B-02).
 */
export const menuRouter = Router();

menuRouter.all('*', (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'B-02: Module menu chưa cài đặt.' });
});
