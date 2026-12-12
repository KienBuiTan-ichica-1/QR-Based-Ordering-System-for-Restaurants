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

export type PhienStatus = 'Đang phục vụ' | 'Đã chốt' | 'Đã đóng';

export interface CustomerSessionContext {
  device_token: string;
  ma_phien: number;
  ma_ban: number;
  ten_ban: string;
  trang_thai: PhienStatus;
}

declare global {
  namespace Express {
    interface Request {
      staff?: StaffUser;
      deviceToken?: string;
      customerSession?: CustomerSessionContext;
      /** Phần B (B-02): ngôn ngữ đã lưu của thiết bị (cột THIET_BI.ngon_ngu). */
      ngonNguDaLuu?: 'vi' | 'en';
    }
  }
}
