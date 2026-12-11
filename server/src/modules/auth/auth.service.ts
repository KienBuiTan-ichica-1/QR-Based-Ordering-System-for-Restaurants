import bcrypt from 'bcryptjs';
import { env } from '../../config/env';
import { generateRandomToken } from '../../middlewares/auth';
import { AppError } from '../../utils/errors';
import { authRepository } from './auth.repository';

export const authService = {
  async login(tenDangNhap: string, matKhau: string) {
    const account = await authRepository.findAccountByUsername(tenDangNhap.trim());

    if (!account) {
      // U014 3a: báo lỗi chung, không nói rõ sai tên hay sai mật khẩu
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    if (account.trang_thai === 'Khoá') {
      // U014 3c: tài khoản bị quản lý khoá
      throw new AppError(
        403,
        'ACCOUNT_LOCKED',
        'Tài khoản đã bị khoá. Vui lòng liên hệ quản lý.',
      );
    }

    const now = new Date();
    if (account.khoa_den && new Date(account.khoa_den) > now) {
      const remainingSeconds = Math.ceil(
        (new Date(account.khoa_den).getTime() - now.getTime()) / 1000,
      );
      throw new AppError(
        429,
        'LOGIN_TEMP_LOCKED',
        `Tài khoản đang bị tạm khoá do nhập sai mật khẩu nhiều lần. Vui lòng thử lại sau ${remainingSeconds} giây.`,
        {
          khoa_den: new Date(account.khoa_den).toISOString(),
          con_lai_giay: remainingSeconds,
        },
      );
    }

    const isMatch = await bcrypt.compare(matKhau, account.mat_khau_bam);
    if (!isMatch) {
      const nextAttempts = account.so_lan_sai_mat_khau + 1;
      if (nextAttempts >= env.LOGIN_MAX_ATTEMPTS) {
        const lockUntil = new Date(now.getTime() + env.LOGIN_LOCK_MINUTES * 60 * 1000);
        // Đặt lại bộ đếm về 0 khi hết thời gian tạm khoá có thể thử lại chu kỳ mới
        await authRepository.updateLoginFailure(account.ma_tai_khoan, 0, lockUntil);
        const remainingSeconds = Math.ceil((lockUntil.getTime() - now.getTime()) / 1000);
        throw new AppError(
          429,
          'LOGIN_TEMP_LOCKED',
          `Bạn đã nhập sai mật khẩu ${env.LOGIN_MAX_ATTEMPTS} lần liên tiếp. Tài khoản bị tạm khoá ${env.LOGIN_LOCK_MINUTES} phút.`,
          {
            khoa_den: lockUntil.toISOString(),
            con_lai_giay: remainingSeconds,
          },
        );
      }

      await authRepository.updateLoginFailure(account.ma_tai_khoan, nextAttempts, null);
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.');
    }

    await authRepository.resetLoginFailures(account.ma_tai_khoan);

    const maSession = generateRandomToken(32); // 64 ký tự hex
    const csrfToken = generateRandomToken(24);
    const expiresAt = new Date(now.getTime() + env.SESSION_IDLE_HOURS * 60 * 60 * 1000);
    await authRepository.createSession(maSession, account.ma_tai_khoan, expiresAt);

    return {
      maSession,
      csrfToken,
      user: {
        ma_tai_khoan: account.ma_tai_khoan,
        ten_dang_nhap: account.ten_dang_nhap,
        ho_ten: account.ho_ten,
        vai_tro: account.vai_tro,
        can_doi_mat_khau: account.can_doi_mat_khau,
      },
    };
  },

  async logout(maSession: string) {
    await authRepository.deleteSession(maSession);
  },

  async changePassword(maTaiKhoan: number, matKhauCu: string, matKhauMoi: string) {
    const account = await authRepository.findAccountById(maTaiKhoan);
    if (!account) {
      throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản.');
    }

    const isMatch = await bcrypt.compare(matKhauCu, account.mat_khau_bam);
    if (!isMatch) {
      throw new AppError(401, 'WRONG_OLD_PASSWORD', 'Mật khẩu hiện tại không đúng.');
    }

    if (matKhauCu === matKhauMoi) {
      throw new AppError(
        400,
        'PASSWORD_UNCHANGED',
        'Mật khẩu mới không được trùng với mật khẩu hiện tại.',
      );
    }

    const hashed = await bcrypt.hash(matKhauMoi, 10);
    await authRepository.updatePassword(maTaiKhoan, hashed);
  },
};
