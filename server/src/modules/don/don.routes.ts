import { Router } from 'express';

/**
 * Module của Người A: Gửi đơn và xem đơn (A-03).
 */
export const donRouter = Router();

donRouter.all('*', (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'A-03: Module đơn chưa cài đặt.' });
});
