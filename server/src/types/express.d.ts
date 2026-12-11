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
      /** Phần B (B-01): token thiết bị khách, middleware ganThietBi gắn vào. */
      deviceToken?: string;
      /** Phần B (B-02): ngôn ngữ đã lưu của thiết bị (cột THIET_BI.ngon_ngu). */
      ngonNguDaLuu?: 'vi' | 'en';
    }
  }
}
