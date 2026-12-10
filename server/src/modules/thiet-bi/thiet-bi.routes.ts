import { Router } from 'express';

/**
 * Module của Người B: Thiết bị khách và ngôn ngữ (B-01, B-02).
 */
export const thietBiRouter = Router();

thietBiRouter.all('*', (_req, res) => {
  res.status(501).json({
    code: 'NOT_IMPLEMENTED',
    message: 'B-01/B-02: Module thiết bị chưa cài đặt.',
  });
});
