import { apiRequest } from './api';

export type TrangThaiMonBep = 'Chờ' | 'Đang làm' | 'Xong' | 'Huỷ';
export type TinhTrangMonBep = 'Còn' | 'Hết';

export interface BepMonItem {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  ten_mon: string;
  ma_phien: number;
  ma_ban: number;
  ten_ban: string;
  so_luong: number;
  ghi_chu: string | null;
  trang_thai: TrangThaiMonBep;
  thoi_gian_gui: string;
  thoi_gian_doi_trang_thai: string;
  is_moi: boolean;
}

export interface BepThucDonItem {
  ma_mon: number;
  ten_viet: string;
  tinh_trang: TinhTrangMonBep;
  ten_danh_muc: string;
}

export interface PendingMonItem {
  ma_mtd: number;
  ma_don: number;
  ma_phien: number;
  ten_ban: string;
  so_luong: number;
  ghi_chu: string | null;
  thoi_gian_gui: string;
}

export interface UpdateTinhTrangResponse {
  ma_mon: number;
  ten_viet: string;
  tinh_trang: TinhTrangMonBep;
  mon_dang_cho: PendingMonItem[];
}

export function fetchBepMon(tab: 'dang-xu-ly' | 'vua-xong'): Promise<BepMonItem[]> {
  return apiRequest<BepMonItem[]>(`/api/bep/mon?tab=${tab}`);
}

export function fetchBepThucDon(): Promise<BepThucDonItem[]> {
  return apiRequest<BepThucDonItem[]>('/api/bep/thuc-don');
}

export function updateMonTrangThai(
  maMtd: number,
  trang_thai: 'Đang làm' | 'Xong',
): Promise<{ ma_mtd: number; trang_thai: string }> {
  return apiRequest(`/api/mon-trong-don/${maMtd}/trang-thai`, {
    method: 'PATCH',
    body: { trang_thai },
  });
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

export function updateMonTinhTrang(
  maMon: number,
  tinh_trang: TinhTrangMonBep,
): Promise<UpdateTinhTrangResponse> {
  return apiRequest<UpdateTinhTrangResponse>(`/api/bep/mon/${maMon}/tinh-trang`, {
    method: 'PATCH',
    body: { tinh_trang },
  });
}
