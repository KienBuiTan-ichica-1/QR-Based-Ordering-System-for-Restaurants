import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/role';

/**
 * Module của Người A: Màn hình bếp và huỷ món (A-04).
 * Đã gắn sẵn middleware C-02 (chỉ vai trò 'bếp' được gọi /api/bep/*).
 */
export const bepRouter = Router();

bepRouter.get('/mon', requireStaffAuth, requireRole('bếp'), (_req, res) => {
  res.status(501).json({ code: 'NOT_IMPLEMENTED', message: 'A-04: GET /api/bep/mon chưa cài đặt.' });
});
