import { Router } from 'express';
import { requireStaffAuth } from '../../middlewares/auth';
import { verifyCsrf } from '../../middlewares/csrf';
import { requireRole } from '../../middlewares/role';
import { banController } from './ban.controller';
import { danhMucController } from './danh-muc.controller';
import { monController } from './mon.controller';
import { nhanVienController } from './nhan-vien.controller';
import { thongKeController } from './thong-ke.controller';
import { dishImageUpload } from './upload';

export const quanLyRouter = Router();

// Mọi API dưới /api/quan-ly đều yêu cầu: đăng nhập + đúng vai trò 'quản lý' + CSRF cho thao tác ghi
quanLyRouter.use(requireStaffAuth, requireRole('quản lý'), verifyCsrf);

// Thẻ vị cố định phục vụ M11
quanLyRouter.get('/the-vi', monController.listTasteTags);

// C-04: Quản lý danh mục (E8)
quanLyRouter.get('/danh-muc', danhMucController.list);
quanLyRouter.post('/danh-muc', danhMucController.create);
quanLyRouter.put('/danh-muc/:id', danhMucController.update);
quanLyRouter.delete('/danh-muc/:id', danhMucController.remove);

// C-03: Quản lý món & upload ảnh (E1, E2, U012)
quanLyRouter.post('/anh', dishImageUpload.single('file'), monController.uploadImage);
quanLyRouter.get('/mon', monController.list);
quanLyRouter.post('/mon', monController.create);
quanLyRouter.put('/mon/:id', monController.update);
quanLyRouter.patch('/mon/:id/hien-thi', monController.setVisibility);
quanLyRouter.patch('/mon/:id/tinh-trang', monController.setAvailability);
quanLyRouter.delete('/mon/:id', monController.remove);

// C-05: Quản lý bàn, QR & tài khoản nhận tiền (A1, A2, E3, E4, U013)
quanLyRouter.get('/ban', banController.list);
quanLyRouter.post('/ban', banController.create);
quanLyRouter.put('/ban/:id', banController.update);
quanLyRouter.delete('/ban/:id', banController.remove);
quanLyRouter.get('/ban/:id/qr', banController.downloadQr);
quanLyRouter.post('/ban/:id/qr', banController.regenerateQr);
quanLyRouter.get('/tai-khoan-nhan-tien', banController.getBankAccount);
quanLyRouter.put('/tai-khoan-nhan-tien', banController.saveBankAccount);

// C-06: Quản lý tài khoản nhân viên (E5, U015)
quanLyRouter.get('/nhan-vien', nhanVienController.list);
quanLyRouter.post('/nhan-vien', nhanVienController.create);
quanLyRouter.patch('/nhan-vien/:id/khoa', nhanVienController.lock);
quanLyRouter.patch('/nhan-vien/:id/mo-khoa', nhanVienController.unlock);
quanLyRouter.patch('/nhan-vien/:id/vai-tro', nhanVienController.changeRole);
quanLyRouter.post('/nhan-vien/:id/dat-lai-mat-khau', nhanVienController.resetPassword);

// Thống kê doanh thu & món bán chạy (chỉ tính hoá đơn Đã thanh toán)
quanLyRouter.get('/thong-ke', thongKeController.get);
