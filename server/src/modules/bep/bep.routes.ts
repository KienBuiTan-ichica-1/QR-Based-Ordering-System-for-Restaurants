import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireRole } from '../../middlewares/role';

/**
 * Module của Người A: Màn hình bếp và huỷ món (A-04).
 * Đã gắn đầy đủ middleware C-02: phân quyền chặt theo vai trò (E7) và chống CSRF (N3).
 */
export const bepRouter = Router();

bepRouter.get('/mon', requireStaffAuth, requireRole('bếp'), (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'A-04: GET /api/bep/mon chưa cài đặt.' });
});

bepRouter.patch(
  '/mon/:id/tinh-trang',
  requireStaffAuth,
  requireRole('bếp'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-04: PATCH /api/bep/mon/:id/tinh-trang chưa cài đặt.',
    });
  },
);

/**
 * Router gắn tại `/api/mon-trong-don`:
 * - PATCH /api/mon-trong-don/:id/trang-thai (chỉ vai trò 'bếp' + CSRF)
 * - POST  /api/mon-trong-don/:id/huy        (vai trò 'bếp' hoặc 'thu ngân' + CSRF)
 */
export const monTrongDonRouter = Router();

monTrongDonRouter.patch(
  '/:id/trang-thai',
  requireStaffAuth,
  requireRole('bếp'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-04: PATCH /api/mon-trong-don/:id/trang-thai chưa cài đặt.',
    });
  },
);

monTrongDonRouter.post(
  '/:id/huy',
  requireStaffAuth,
  requireRole('bếp', 'thu ngân'),
  verifyCsrf,
  (_req, res) => {
    res.status(501).json({
      code: 'NOT_IMPLEMENTED',
      message: 'A-04: POST /api/mon-trong-don/:id/huy chưa cài đặt.',
    });
  },
);
