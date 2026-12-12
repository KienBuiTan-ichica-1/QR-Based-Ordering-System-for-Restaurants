/**
 * "Món dạng chuẩn" dùng chung cho module menu và module AI (đọc từ bảng MON, PA3 4.2.4).
 *
 * Giá trị enum giữ NGUYÊN như CSDL ('Còn', 'Hết', 'Hiện', 'Ẩn', thẻ vị 'Cay' | 'Ngọt' | 'Chua' | 'Mặn').
 * Khi so sánh chuỗi có dấu luôn dùng chuan() — chữ "ọ" có thể lưu bằng 1 hoặc 2 ký tự Unicode.
 */
export interface Mon {
  maMon: number;
  tenViet: string;
  tenAnh: string | null;
  moTaViet: string | null;
  moTaAnh: string | null;
  nguyenLieuViet: string | null;
  nguyenLieuAnh: string | null;
  hinhAnh: string | null;
  gia: number;
  maDanhMuc: number;
  mucCay: number;
  cheDoAn: string | null;
  tinhTrang: string;
  hienThi: string;
  theVi: string[];
}

export interface DanhMuc {
  maDanhMuc: number;
  tenViet: string;
  tenAnh: string | null;
}

/** Chuẩn hoá để so sánh: Unicode NFC, bỏ khoảng trắng hai đầu, chữ thường. */
export const chuan = (s: string) => s.normalize('NFC').trim().toLowerCase();

export const laConHang = (mon: Mon) => chuan(mon.tinhTrang) === chuan('Còn');
export const laDangHien = (mon: Mon) => chuan(mon.hienThi) === chuan('Hiện');
/** Món còn bán được: đang Hiện và còn hàng. */
export const conBan = (mon: Mon) => laConHang(mon) && laDangHien(mon);
