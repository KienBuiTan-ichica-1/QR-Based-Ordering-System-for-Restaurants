import { Router } from 'express';

/**
 * Module của Người A: Thanh toán và hoá đơn VietQR (A-05).
 */
export const hoaDonRouter = Router();

hoaDonRouter.all('*', (_req, res) => {
  res.status(501).json({
    code: 'NOT_IMPLEMENTED',
    message: 'A-05: Module hoá đơn chưa cài đặt.',
  });
});
