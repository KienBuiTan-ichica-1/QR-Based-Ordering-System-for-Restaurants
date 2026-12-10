import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireRole } from '../../middlewares/role';

/**
 * Module của Người A: Bàn và phiên phục vụ (A-02).
 * Đã gắn sẵn ví dụ middleware C-02 để Người A sử dụng trực tiếp.
 */
export const banPhienRouter = Router();

banPhienRouter.get('/ban', requireStaffAuth, requireRole('thu ngân'), (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'A-02: GET /api/ban chưa cài đặt.' });
});

banPhienRouter.post(
  '/ban/:id/mo',
  requireStaffAuth,
  requireRole('thu ngân'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-02: POST /api/ban/:id/mo chưa cài đặt.',
    });
  },
);
