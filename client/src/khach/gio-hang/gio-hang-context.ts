import { createContext, useContext } from 'react';
import type { MonKhach } from '../api/kieu';

/**
 * GIỎ HÀNG dùng chung cho M01/M04 (thêm món) và M03 (sửa, gửi đơn).
 * Giỏ chỉ nằm ở TRÌNH DUYỆT (localStorage), mỗi bàn một giỏ. Chỉ khi bấm "Gửi đơn" ở M03
 * mới thành đơn trong CSDL. Tệp này chỉ khai báo kiểu và hook; phần xử lý ở GioHangProvider.tsx.
 */
export const GHI_CHU_TOI_DA = 200; // luật B: ghi chú tối đa 200 ký tự
export const SO_MON_TOI_DA = 20; // tối đa 20 món mỗi đơn

export interface MonTrongGio {
  maMon: number;
  ten: string; // tên lúc thêm (dự phòng khi chưa tải xong thực đơn)
  gia: number; // giá khách thấy lúc thêm → gửi kèm để server phát hiện giá đổi
  soLuong: number;
  ghiChu: string;
  khongCon?: boolean; // server báo món đã hết → tô đỏ
}

export interface GioHang {
  dsMon: MonTrongGio[];
  tongSoLuong: number;
  tamTinh: number;
  them(mon: Pick<MonKhach, 'maMon' | 'ten' | 'gia'>): void;
  doiSoLuong(maMon: number, chenhLech: number): void;
  doiGhiChu(maMon: number, ghiChu: string): void;
  xoa(maMon: number): void;
  capNhatGia(giaMoi: { maMon: number; gia: number }[]): void; // khi 409 GIA_DOI
  danhDauKhongCon(dsMaMon: number[]): void; // khi 422 MON_KHONG_CON
  lamTrong(): void;
}

export const GioHangContext = createContext<GioHang | null>(null);

export function useGioHang(): GioHang {
  const ctx = useContext(GioHangContext);
  if (!ctx) throw new Error('useGioHang phải dùng bên trong <GioHangProvider>');
  return ctx;
}
