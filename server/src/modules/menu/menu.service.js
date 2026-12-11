// SERVICE thực đơn: luật nghiệp vụ, không SQL, không req/res.
//
// Luật áp dụng:
//   - Món "Ẩn" (hien_thi = Ẩn) KHÔNG gửi cho khách.
//   - Món "Hết" VẪN gửi (giao diện làm mờ và ghi "Hết món" — B1/M01).
//   - Chọn chữ theo ngôn ngữ; món chưa có bản tiếng Anh thì dùng tiếng Việt (không để trống, N8).
//
// Kết quả gửi cho khách theo quy ước PA3 6.1: tên trường trùng tên cột (snake_case),
// giá trị enum viết như trong CSDL ('Còn', 'Ngọt'...).
import { raApi, THE_VI, TINH_TRANG } from './giaTri.js'

/** Lấy chữ theo ngôn ngữ, thiếu bản tiếng Anh thì lùi về tiếng Việt. */
export const chon = (ngonNgu, viet, anh) => (ngonNgu === 'en' && anh ? anh : viet)

/** Tên, mô tả, nguyên liệu của món theo ngôn ngữ (dùng chung cho menu và hỏi đáp AI). */
export const chuCuaMon = (mon, ngonNgu) => ({
  ten: chon(ngonNgu, mon.tenViet, mon.tenAnh),
  moTa: chon(ngonNgu, mon.moTaViet, mon.moTaAnh) || '',
  nguyenLieu: chon(ngonNgu, mon.nguyenLieuViet, mon.nguyenLieuAnh) || '',
})

/** Món dạng chuẩn (trong code) → dạng JSON gửi cho khách. */
export function monChoKhach(mon, ngonNgu) {
  const chu = chuCuaMon(mon, ngonNgu)
  return {
    ma_mon: mon.maMon,
    ten: chu.ten,
    mo_ta: chu.moTa,
    nguyen_lieu: chu.nguyenLieu,
    hinh_anh: mon.hinhAnh,
    gia: mon.gia,
    ma_danh_muc: mon.maDanhMuc,
    the_vi: mon.theVi.map((v) => raApi(THE_VI, v)),
    muc_cay: mon.mucCay,
    che_do_an: mon.cheDoAn,
    tinh_trang: raApi(TINH_TRANG, mon.tinhTrang),
  }
}

export function taoDichVuMenu(khoMenu) {
  return {
    /** Thực đơn hiển thị cho khách (M01). */
    async layThucDon(ngonNgu) {
      const [danhMuc, dsMon] = await Promise.all([khoMenu.layDanhMuc(), khoMenu.layTatCaMon()])
      return {
        danh_muc: danhMuc.map((d) => ({ ma_danh_muc: d.maDanhMuc, ten: chon(ngonNgu, d.tenViet, d.tenAnh) })),
        mon: dsMon.filter((m) => m.hienThi === 'Hien').map((m) => monChoKhach(m, ngonNgu)),
      }
    },
    /** Toàn bộ món dạng chuẩn (kể cả Hết/Ẩn) — mô-đun AI dùng để lọc lại gợi ý. */
    layTatCaMon: () => khoMenu.layTatCaMon(),
  }
}
