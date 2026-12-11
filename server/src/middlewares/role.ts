import type { NextFunction, Request, Response } from 'express';
import type { StaffRole } from '../types/express';
import { AppError } from '../utils/errors';

/**
 * Middleware C-02: phân quyền chặt theo vai trò ở backend (E7).
 * Quản lý KHÔNG mặc nhiên có quyền của bếp hay thu ngân.
 * Đồng thời chặn truy cập chức năng nếu nhân viên chưa đổi mật khẩu bắt buộc (U014 4c).
 */
export function requireRole(...allowedRoles: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const staff = req.staff;
    if (!staff) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tiếp tục.'));
      return;
    }

    if (staff.can_doi_mat_khau) {
      next(
        new AppError(
          403,
          'PASSWORD_CHANGE_REQUIRED',
          'Bạn cần đổi mật khẩu trước khi sử dụng chức năng này.',
        ),
      );
      return;
    }

    if (!allowedRoles.includes(staff.vai_tro)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          'Bạn không có quyền thực hiện chức năng này.',
        ),
      );
      return;
    }

    next();
  };
}
