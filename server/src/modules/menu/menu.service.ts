import type { NgonNgu } from '../thiet-bi/ngon-ngu';
import type { KhoMenu } from './menu.repository';
import { laDangHien, type Mon } from './menu.types';

/**
 * SERVICE thực đơn: luật nghiệp vụ, không SQL, không req/res.
 *   - Món "Ẩn" KHÔNG gửi cho khách.
 *   - Món "Hết" VẪN gửi (giao diện làm mờ và ghi "Hết món" — B1/M01).
 *   - Chọn chữ theo ngôn ngữ; món chưa có bản tiếng Anh thì dùng tiếng Việt (N8).
 * Kết quả theo quy ước PA3 6.1: tên trường trùng tên cột (snake_case), enum viết như CSDL.
 */

/** Lấy chữ theo ngôn ngữ, thiếu bản tiếng Anh thì lùi về tiếng Việt. */
export const chon = (ngonNgu: NgonNgu, viet: string | null, anh: string | null) =>
  (ngonNgu === 'en' && anh ? anh : viet) ?? '';

/** Tên, mô tả, nguyên liệu của món theo ngôn ngữ (dùng chung cho menu và hỏi đáp AI). */
export const chuCuaMon = (mon: Mon, ngonNgu: NgonNgu) => ({
  ten: chon(ngonNgu, mon.tenViet, mon.tenAnh),
  moTa: chon(ngonNgu, mon.moTaViet, mon.moTaAnh),
  nguyenLieu: chon(ngonNgu, mon.nguyenLieuViet, mon.nguyenLieuAnh),
});

/** Món dạng chuẩn → JSON gửi cho khách (một phần tử của `mon` trong GET /api/menu). */
export function monChoKhach(mon: Mon, ngonNgu: NgonNgu) {
  const chu = chuCuaMon(mon, ngonNgu);
  return {
    ma_mon: mon.maMon,
    ten: chu.ten,
    mo_ta: chu.moTa,
    nguyen_lieu: chu.nguyenLieu,
    hinh_anh: mon.hinhAnh,
    gia: mon.gia,
    ma_danh_muc: mon.maDanhMuc,
    the_vi: mon.theVi,
    muc_cay: mon.mucCay,
    che_do_an: mon.cheDoAn,
    tinh_trang: mon.tinhTrang,
  };
}

export function taoDichVuMenu(kho: KhoMenu) {
  return {
    /** Thực đơn hiển thị cho khách (M01). */
    async layThucDon(ngonNgu: NgonNgu) {
      const [danhMuc, dsMon] = await Promise.all([kho.layDanhMuc(), kho.layTatCaMon()]);
      return {
        danh_muc: danhMuc.map((d) => ({ ma_danh_muc: d.maDanhMuc, ten: chon(ngonNgu, d.tenViet, d.tenAnh) })),
        mon: dsMon.filter(laDangHien).map((m) => monChoKhach(m, ngonNgu)),
      };
    },
    /** Toàn bộ món dạng chuẩn (kể cả Hết/Ẩn) — module AI dùng để lọc lại gợi ý. */
    layTatCaMon: () => kho.layTatCaMon(),
    banHopLe: (ban: string) => kho.banHopLe(ban),
  };
}

export type DichVuMenu = ReturnType<typeof taoDichVuMenu>;
