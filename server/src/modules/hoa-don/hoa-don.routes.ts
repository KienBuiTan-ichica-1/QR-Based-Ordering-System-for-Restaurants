import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import {
  requireCustomerSession,
  requireDeviceToken,
  verifyCustomerOrigin,
} from '../../middlewares/customerAuth';
import { requireRole } from '../../middlewares/role';
import { hoaDonController } from './hoa-don.controller';

/**
 * Router gắn tại `/api/hoa-don`:
 * - PUT   /api/hoa-don/:id/hinh-thuc        (Khách: Origin + PHIEN_TOKEN hiệu lực + phiên Đã chốt)
 * - POST  /api/hoa-don/:id/da-chuyen-khoan  (Khách: Origin + PHIEN_TOKEN hiệu lực + phiên Đã chốt)
 * - GET   /api/hoa-don/:id                  (Khách: device_token từng có PHIEN_TOKEN của phiên — D7)
 * - PATCH /api/hoa-don/:id/hinh-thuc        (Thu ngân: vai_tro='thu ngân' + CSRF)
 * - POST  /api/hoa-don/:id/xac-nhan         (Thu ngân: vai_tro='thu ngân' + CSRF)
 */
export const hoaDonRouter = Router();

hoaDonRouter.put(
  '/:id/hinh-thuc',
  verifyCustomerOrigin,
  requireCustomerSession(['Đã chốt']),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: PUT /api/hoa-don/:id/hinh-thuc chưa cài đặt.',
    });
  },
);

hoaDonRouter.post(
  '/:id/da-chuyen-khoan',
  verifyCustomerOrigin,
  requireCustomerSession(['Đã chốt']),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: POST /api/hoa-don/:id/da-chuyen-khoan chưa cài đặt.',
    });
  },
);

hoaDonRouter.get('/:id', requireDeviceToken, (_req, res) => {
  res.status(501).json({
    code: 'NOT_IMPLEMENTED',
    message: 'A-05: GET /api/hoa-don/:id chưa cài đặt.',
  });
});

hoaDonRouter.patch(
  '/:id/hinh-thuc',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: PATCH /api/hoa-don/:id/hinh-thuc chưa cài đặt.',
    });
  },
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
 * - GET  /api/phien/tam-tinh   (Khách: PHIEN_TOKEN hiệu lực)
 * - POST /api/phien/chot       (Khách: Origin + PHIEN_TOKEN hiệu lực + phiên Đang phục vụ)
 * - GET  /api/ban/:id/hoa-don  (Thu ngân: vai_tro='thu ngân')
 * - POST /api/phien/:id/mo-lai (Thu ngân: vai_tro='thu ngân' + CSRF)
 */
export const hoaDonPhienBanRouter = Router();

hoaDonPhienBanRouter.get(
  '/phien/tam-tinh',
  requireCustomerSession(['Đang phục vụ', 'Đã chốt']),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: GET /api/phien/tam-tinh chưa cài đặt.',
    });
  },
);

hoaDonPhienBanRouter.post(
  '/phien/chot',
  verifyCustomerOrigin,
  requireCustomerSession(['Đang phục vụ']),
  (req, res, next) => void hoaDonController.chotPhien(req, res, next),
);

hoaDonPhienBanRouter.get(
  '/ban/:id/hoa-don',
  requireStaffAuth,
  requireRole('thu ngân'),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: GET /api/ban/:id/hoa-don chưa cài đặt.',
    });
  },
);

hoaDonPhienBanRouter.post(
  '/phien/:id/mo-lai',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-05: POST /api/phien/:id/mo-lai chưa cài đặt.',
    });
  },
);
