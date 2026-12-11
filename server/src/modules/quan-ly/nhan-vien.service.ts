import bcrypt from 'bcryptjs';
import type { StaffRole } from '../../types/express';
import { AppError } from '../../utils/errors';
import { nhanVienRepository } from './nhan-vien.repository';

export const nhanVienService = {
  async list() {
    return nhanVienRepository.listAll();
  },

  async create(input: {
    ten_dang_nhap: string;
    ho_ten: string;
    mat_khau: string;
    vai_tro: StaffRole;
  }) {
    const username = input.ten_dang_nhap.trim();
    const existing = await nhanVienRepository.findByUsername(username);
    if (existing) {
      throw new AppError(409, 'DUPLICATE_USERNAME', `Tên đăng nhập "${username}" đã tồn tại.`);
    }

    const matKhauBam = await bcrypt.hash(input.mat_khau, 10);
    return nhanVienRepository.create({
      ten_dang_nhap: username,
      mat_khau_bam: matKhauBam,
      ho_ten: input.ho_ten.trim(),
      vai_tro: input.vai_tro,
    });
  },

  async lock(id: number) {
    try {
      return await nhanVienRepository.lockAccount(id);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        throw new AppError(404, 'STAFF_NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
      }
      if (err instanceof Error && err.message === 'LAST_MANAGER') {
        throw new AppError(
          409,
          'LAST_MANAGER_REQUIRED',
          'Không thể khoá tài khoản quản lý cuối cùng đang hoạt động.',
        );
      }
      throw err;
    }
  },

  async unlock(id: number) {
    const existing = await nhanVienRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'STAFF_NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
    }
    return nhanVienRepository.unlockAccount(id);
  },

  async changeRole(id: number, vaiTro: StaffRole) {
    try {
      return await nhanVienRepository.changeRole(id, vaiTro);
    } catch (err) {
      if (err instanceof Error && err.message === 'NOT_FOUND') {
        throw new AppError(404, 'STAFF_NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
      }
      if (err instanceof Error && err.message === 'LAST_MANAGER') {
        throw new AppError(
          409,
          'LAST_MANAGER_REQUIRED',
          'Không thể đổi vai trò của tài khoản quản lý cuối cùng đang hoạt động.',
        );
      }
      throw err;
    }
  },

  async resetPassword(id: number, matKhauMoi: string) {
    const existing = await nhanVienRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'STAFF_NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
    }
    const matKhauBam = await bcrypt.hash(matKhauMoi, 10);
    return nhanVienRepository.resetPassword(id, matKhauBam);
  },
};
