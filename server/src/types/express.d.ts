export type StaffRole = 'bếp' | 'thu ngân' | 'quản lý';
export type AccountStatus = 'Mở' | 'Khoá';

export interface StaffUser {
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  ho_ten: string;
  vai_tro: StaffRole;
  trang_thai: AccountStatus;
  can_doi_mat_khau: boolean;
  ma_session: string;
}

declare global {
  namespace Express {
    interface Request {
      staff?: StaffUser;
    }
  }
}
