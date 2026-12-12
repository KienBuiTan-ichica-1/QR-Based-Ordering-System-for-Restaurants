import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireRole } from '../../middlewares/role';
import { bepController } from './bep.controller';

/**
 * Router gắn tại `/api/bep`
 * - GET   /api/bep/mon?tab=dang-xu-ly|vua-xong
 * - PATCH /api/bep/mon/:id/tinh-trang
 */
export const bepRouter = Router();

bepRouter.get(
  '/mon',
  requireStaffAuth,
  requireRole('bếp'),
  (req, res, next) => void bepController.getMonList(req, res, next),
);

bepRouter.get(
  '/thuc-don',
  requireStaffAuth,
  requireRole('bếp'),
  (req, res, next) => void bepController.getThucDon(req, res, next),
);

bepRouter.patch(
  '/mon/:id/tinh-trang',
  requireStaffAuth,
  requireRole('bếp'),
  verifyCsrf,
  (req, res, next) => void bepController.updateMonTinhTrang(req, res, next),
);

/**
 * Router gắn tại `/api/mon-trong-don`
 * - PATCH /api/mon-trong-don/:id/trang-thai (bếp)
 * - POST  /api/mon-trong-don/:id/huy (bếp hoặc thu ngân)
 */
export const monTrongDonRouter = Router();

monTrongDonRouter.patch(
  '/:id/trang-thai',
  requireStaffAuth,
  requireRole('bếp'),
  verifyCsrf,
  (req, res, next) => void bepController.updateMonTrangThai(req, res, next),
);

monTrongDonRouter.post(
  '/:id/huy',
  requireStaffAuth,
  requireRole('bếp', 'thu ngân'),
  verifyCsrf,
  (req, res, next) => void bepController.huyMonTrongDon(req, res, next),
);
