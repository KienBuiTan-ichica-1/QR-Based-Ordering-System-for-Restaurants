import { Router } from 'express';
import { requireCustomerSession, verifyCustomerOrigin } from '../../middlewares/customerAuth';
import { donController } from './don.controller';

/**
 * Module của Người A: Gửi đơn (A-03, B3–B5).
 * Bắt buộc kiểm tra Origin (N3), PHIEN_TOKEN còn hiệu lực và phiên phải ở trạng thái 'Đang phục vụ'.
 */
export const donRouter = Router();

donRouter.post(
  '/',
  verifyCustomerOrigin,
  requireCustomerSession(['Đang phục vụ']),
  (req, res, next) => void donController.createOrder(req, res, next),
);
