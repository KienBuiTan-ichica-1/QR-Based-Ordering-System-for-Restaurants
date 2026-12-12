import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireRole } from '../../middlewares/role';
import { hoaDonController, verifyCustomerOrigin } from './hoa-don.controller';

/**
 * Router gắn tại `/api/hoa-don`:
 * - PUT   /api/hoa-don/:id/hinh-thuc        (Khách chọn hình thức thanh toán)
 * - POST  /api/hoa-don/:id/da-chuyen-khoan  (Khách báo đã chuyển khoản)
 * - GET   /api/hoa-don/:id                  (Khách đọc trạng thái hoá đơn, kể cả sau đóng phiên)
 * - PATCH /api/hoa-don/:id/hinh-thuc        (Thu ngân đổi hình thức thanh toán)
 * - POST  /api/hoa-don/:id/xac-nhan         (Thu ngân xác nhận thanh toán & đóng phiên)
 */
export const hoaDonRouter = Router();

hoaDonRouter.put(
  '/:id/hinh-thuc',
  verifyCustomerOrigin,
  (req, res, next) => void hoaDonController.selectCustomerPaymentMethod(req, res, next),
);

hoaDonRouter.post(
  '/:id/da-chuyen-khoan',
  verifyCustomerOrigin,
  (req, res, next) => void hoaDonController.reportTransfer(req, res, next),
);

hoaDonRouter.get(
  '/:id',
  (req, res, next) => void hoaDonController.getHoaDonForCustomer(req, res, next),
);

hoaDonRouter.patch(
  '/:id/hinh-thuc',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (req, res, next) => void hoaDonController.updateCashierPaymentMethod(req, res, next),
);

hoaDonRouter.post(
  '/:id/xac-nhan',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (req, res, next) => void hoaDonController.confirmPayment(req, res, next),
);

/**
 * Router gắn tại `/api` cho các đường dẫn thanh toán thuộc `/phien` và `/ban`:
 * - GET  /api/phien/tam-tinh   (Khách xem tổng tiền tạm)
 * - POST /api/phien/chot       (Khách chốt đơn & tạo hoá đơn)
 * - GET  /api/ban/:id/hoa-don  (Thu ngân xem hoá đơn Chờ thanh toán của bàn)
 * - POST /api/phien/:id/mo-lai (Thu ngân mở lại phiên trước khi xác nhận thanh toán)
 */
export const hoaDonPhienBanRouter = Router();

hoaDonPhienBanRouter.get(
  '/phien/tam-tinh',
  (req, res, next) => void hoaDonController.getTamTinh(req, res, next),
);

hoaDonPhienBanRouter.post(
  '/phien/chot',
  verifyCustomerOrigin,
  (req, res, next) => void hoaDonController.chotPhien(req, res, next),
);

hoaDonPhienBanRouter.get(
  '/ban/:id/hoa-don',
  requireStaffAuth,
  requireRole('thu ngân'),
  (req, res, next) => void hoaDonController.getPendingHoaDonByBan(req, res, next),
);

hoaDonPhienBanRouter.post(
  '/phien/:id/mo-lai',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (req, res, next) => void hoaDonController.reopenSession(req, res, next),
);
