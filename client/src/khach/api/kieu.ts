import type { NgonNgu } from '../i18n';

/**
 * KIỂU DỮ LIỆU mà màn hình khách dùng (sau khi đã đổi bằng doiVao — xem doi-du-lieu.ts):
 *   - tên trường camelCase:   maMon, donGiaLucDat
 *   - enum mã không dấu:      'Ngot', 'DangLam', 'ChoThanhToan'
 * Server (PA3 6.1) dùng snake_case và enum có dấu; chỉ lớp API đổi qua lại.
 *
 * `ban` trong các hàm là chuỗi trên URL khách quét: /ban/{ban}. QR thật chứa ma_qr (chuỗi hex),
 * khi thử nghiệm có thể dùng số bàn (vd /ban/3). Server tự nhận cả hai.
 */
export type TinhTrangMon = 'Con' | 'Het';
export type TrangThaiMon = 'Cho' | 'DangLam' | 'Xong' | 'Huy';
export type TrangThaiPhien = 'DangPhucVu' | 'DaChot' | 'DaDong';
export type TrangThaiHoaDon = 'ChoThanhToan' | 'DaThanhToan' | 'DaHuy';
export type HinhThucTt = 'TienMat' | 'ChuyenKhoan';

export interface MonKhach {
  maMon: number;
  ten: string;
  moTa: string;
  nguyenLieu: string;
  hinhAnh: string | null;
  gia: number;
  maDanhMuc: number;
  theVi: string[]; // 'Cay' | 'Ngot' | 'Chua' | 'Man' (thẻ mới do quản lý thêm thì giữ nguyên chữ)
  mucCay: number; // 0–3
  cheDoAn: string | null; // vd 'Ăn chay'
  tinhTrang: TinhTrangMon;
}

export interface ThucDon {
  danhMuc: { maDanhMuc: number; ten: string }[];
  mon: MonKhach[];
}

export interface TrangThaiVaoBan {
  daVaoBan: boolean;
  tenBan: string;
  maPhien?: number;
  trangThaiPhien?: TrangThaiPhien;
}

export interface MonGui {
  maMon: number;
  soLuong: number;
  ghiChu: string;
  giaKhachThay: number; // để server phát hiện giá đã đổi (B4)
}

export interface MonTrongDon {
  maMtd: number;
  maMon: number;
  ten: string;
  soLuong: number;
  donGiaLucDat: number;
  ghiChu: string;
  trangThai: TrangThaiMon;
  lyDoHuy: string | null;
}

export interface DonCuaBan {
  tenBan: string;
  trangThaiPhien: TrangThaiPhien;
  maHoaDon: number | null; // có khi phiên Đã chốt (đề xuất bổ sung cho PA3)
  don: { maDon: number; thoiGianGui: string; mon: MonTrongDon[] }[];
}

export interface HoaDon {
  maHoaDon: number;
  maBan: number;
  tongTien: number;
  hinhThucKhachChon: HinhThucTt | null;
  hinhThucTt: HinhThucTt | null;
  trangThai: TrangThaiHoaDon;
  daBaoDaChuyenKhoan: boolean;
  snapshotNganHang: string | null; // dạng "970436 - Vietcombank"
  snapshotSoTaiKhoan: string | null;
  snapshotTenChu: string | null;
}

export interface YeuCauGoiY {
  theVi: string[];
  cheDoAn: string | null;
  nganSach: number | null; // giá tối đa MỖI MÓN (PA2 F1)
  ghiChu: string;
  ngonNgu: NgonNgu;
}

export interface GoiY {
  maMon: number;
  lyDo: string;
  theViTrung?: string[]; // chỉ có ở gợi ý dự phòng
}

export interface KetQuaGoiY {
  goiY: GoiY[];
  duPhong: boolean;
  soLuotConLai: number;
}

export type LoaiTraLoi = 'ai' | 'di-ung' | 'du-phong' | 'het-luot';

export interface KetQuaHoiDap {
  traLoi: string;
  loai: LoaiTraLoi;
  soLuotConLai: number;
}

/** Mọi hàm API phía khách. Bản mock (mock.ts) và bản thật (that.ts) đều theo đúng giao diện này. */
export interface ApiKhach {
  // Người B
  layThucDon(ngonNgu: NgonNgu, ban?: string): Promise<ThucDon>;
  doiNgonNgu(ngonNgu: NgonNgu): Promise<void>;
  goiYMon(yc: YeuCauGoiY): Promise<KetQuaGoiY>;
  hoiDap(maMon: number, cauHoi: string, ngonNgu: NgonNgu): Promise<KetQuaHoiDap>;
  layLuotAi(): Promise<{ soLuotConLai: number }>;
  // Người A (server chưa có: dùng mock trong lúc chờ)
  layTrangThaiPhien(ban: string): Promise<TrangThaiVaoBan>;
  vaoBan(ban: string, maTruyCap: string): Promise<{ maPhien: number; tenBan: string }>;
  guiDon(maYeuCau: string, mon: MonGui[], ban: string): Promise<{ maDon: number }>;
  layDonCuaBan(ban: string, ngonNgu: NgonNgu): Promise<DonCuaBan>;
  chotDon(ban: string): Promise<HoaDon>;
  layHoaDon(maHoaDon: number): Promise<HoaDon>;
  chonHinhThuc(maHoaDon: number, hinhThuc: HinhThucTt): Promise<HoaDon>;
  baoDaChuyenKhoan(maHoaDon: number): Promise<HoaDon>;
}
