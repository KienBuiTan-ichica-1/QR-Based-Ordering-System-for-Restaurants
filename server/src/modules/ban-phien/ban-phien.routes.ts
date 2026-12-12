import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireCustomerSession, verifyCustomerOrigin } from '../../middlewares/customerAuth';
import { requireRole } from '../../middlewares/role';
import { banPhienController } from './ban-phien.controller';

/**
 * Module của Người A: Bàn và phiên phục vụ (A-02).
 * Đã gắn đầy đủ middleware phân quyền (E7), CSRF (N3) và kiểm tra Origin/PHIEN_TOKEN (A5, A7, N3).
 */
export const banPhienRouter = Router();

// --- API phía thu ngân (chỉ vai trò 'thu ngân') ---
banPhienRouter.get('/ban', requireStaffAuth, requireRole('thu ngân'), (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'A-02: GET /api/ban chưa cài đặt.' });
});

banPhienRouter.post(
  '/ban/:id/mo',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (req, res, next) => void banPhienController.openTable(req, res, next),
);

banPhienRouter.post(
  '/phien/:id/cap-ma-moi',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-02: POST /api/phien/:id/cap-ma-moi chưa cài đặt.',
    });
  },
);

banPhienRouter.get(
  '/phien/:id/don',
  requireStaffAuth,
  requireRole('thu ngân'),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-02: GET /api/phien/:id/don chưa cài đặt.',
    });
  },
);

// --- API phía khách ---
banPhienRouter.post(
  '/phien/vao',
  verifyCustomerOrigin,
  (req, res, next) => void banPhienController.joinPhien(req, res, next),
);

banPhienRouter.get('/phien/trang-thai', (_req, res) => {
  res.status(501).json({
    code: 'NOT_IMPLEMENTED',
    message: 'A-02: GET /api/phien/trang-thai chưa cài đặt.',
  });
});

banPhienRouter.get(
  '/phien/don',
  requireCustomerSession(['Đang phục vụ', 'Đã chốt']),
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-03: GET /api/phien/don chưa cài đặt.',
    });
  },
);
