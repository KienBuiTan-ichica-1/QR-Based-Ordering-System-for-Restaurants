import { apiRequest } from './api';

export type TrangThaiBan = 'Trống' | 'Đang phục vụ' | 'Chờ thanh toán' | 'Ngừng sử dụng';
export type HinhThucTt = 'Tiền mặt' | 'Chuyển khoản';
export type TrangThaiMon = 'Chờ' | 'Đang làm' | 'Xong' | 'Huỷ';

export interface ThuNganBanItem {
  ma_ban: number;
  ten_ban: string;
  khu_vuc: string;
  trang_thai: TrangThaiBan;
  ma_phien?: number | null;
  ma_truy_cap?: string | null;
  hinh_thuc_khach_chon?: HinhThucTt | null;
  hinh_thuc_tt?: HinhThucTt | null;
  da_bao_da_chuyen_khoan?: boolean;
}

export interface MoBanResponse {
  ma_phien: number;
  ma_ban: number;
  ten_ban?: string;
  ma_truy_cap: string;
  trang_thai: string;
}

export interface CapMaMoiResponse {
  ma_phien: number;
  ma_truy_cap: string;
}

export interface MonTrongDonItem {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  ten_mon: string;
  so_luong: number;
  don_gia_luc_dat: number;
  ghi_chu: string | null;
  trang_thai: TrangThaiMon;
  ly_do_huy?: string | null;
  thoi_gian_gui?: string;
  thanh_tien?: number;
}

export interface DonOfPhienItem {
  ma_don: number;
  ma_phien: number;
  thoi_gian_gui: string;
  mon_trong_don: MonTrongDonItem[];
}

export interface BanHoaDonDetail {
  ma_hoa_don: number;
  ma_phien: number;
  ma_ban: number;
  ten_ban: string;
  tong_tien: number;
  hinh_thuc_khach_chon: HinhThucTt | null;
  hinh_thuc_tt: HinhThucTt | null;
  trang_thai: 'Chờ thanh toán' | 'Đã thanh toán' | 'Đã huỷ';
  thoi_gian: string;
  da_bao_da_chuyen_khoan: boolean;
  thoi_gian_bao_chuyen_khoan: string | null;
  snapshot_ngan_hang: string | null;
  snapshot_so_tai_khoan: string | null;
  snapshot_ten_chu: string | null;
  mon_trong_don: MonTrongDonItem[];
}

export function fetchDanhSachBan(): Promise<ThuNganBanItem[]> {
  return apiRequest<ThuNganBanItem[]>('/api/ban');
}

export function moBan(maBan: number): Promise<MoBanResponse> {
  return apiRequest<MoBanResponse>(`/api/ban/${maBan}/mo`, { method: 'POST' });
}

export function capMaMoi(maPhien: number): Promise<CapMaMoiResponse> {
  return apiRequest<CapMaMoiResponse>(`/api/phien/${maPhien}/cap-ma-moi`, { method: 'POST' });
}

export function fetchDonCuaPhien(maPhien: number): Promise<DonOfPhienItem[]> {
  return apiRequest<DonOfPhienItem[]>(`/api/phien/${maPhien}/don`);
}

export function huyMonTrongDon(
  maMtd: number,
  ly_do: string,
): Promise<{ ma_mtd: number; trang_thai: string; ly_do_huy: string }> {
  return apiRequest(`/api/mon-trong-don/${maMtd}/huy`, {
    method: 'POST',
    body: { ly_do },
  });
}

export function fetchHoaDonCuaBan(maBan: number): Promise<BanHoaDonDetail> {
  return apiRequest<BanHoaDonDetail>(`/api/ban/${maBan}/hoa-don`);
}

export function doiHinhThucThanhToan(
  maHoaDon: number,
  hinh_thuc: HinhThucTt,
): Promise<BanHoaDonDetail> {
  return apiRequest<BanHoaDonDetail>(`/api/hoa-don/${maHoaDon}/hinh-thuc`, {
    method: 'PATCH',
    body: { hinh_thuc },
  });
}

export function xacNhanThanhToan(maHoaDon: number): Promise<BanHoaDonDetail> {
  return apiRequest<BanHoaDonDetail>(`/api/hoa-don/${maHoaDon}/xac-nhan`, {
    method: 'POST',
  });
}

export function moLaiPhien(
  maPhien: number,
  xac_nhan_canh_bao?: boolean,
): Promise<{
  ma_phien: number;
  ma_ban: number;
  trang_thai_phien: string;
  trang_thai_ban: string;
}> {
  return apiRequest(`/api/phien/${maPhien}/mo-lai`, {
    method: 'POST',
    body: xac_nhan_canh_bao !== undefined ? { xac_nhan_canh_bao } : {},
  });
}
