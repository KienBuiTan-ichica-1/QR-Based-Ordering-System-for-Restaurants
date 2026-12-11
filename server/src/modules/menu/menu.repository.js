// REPOSITORY thực đơn: đọc DANH_MUC, MON, THE_VI, MON_THE_VI (PA3 4.2.4–4.2.6).
//
// Trả về "món dạng chuẩn" dùng chung cho cả mô-đun menu và AI:
//   { maMon, tenViet, tenAnh, moTaViet, moTaAnh, nguyenLieuViet, nguyenLieuAnh, hinhAnh,
//     gia, maDanhMuc, mucCay, cheDoAn, tinhTrang: 'Con'|'Het', hienThi: 'Hien'|'An',
//     theVi: ['Cay'|'Ngot'|'Chua'|'Man'] }
//
// Vì sao đổi 'Còn' → 'Con', 'Ngọt' → 'Ngot'? Xem giaTri.js.
import { DANH_MUC_MAU, MON_MAU } from './duLieuMau.js'
import { HIEN_THI, THE_VI, TINH_TRANG, vaoCode } from './giaTri.js'

const SQL_MON = `
  SELECT m.ma_mon, m.ten_viet, m.ten_anh, m.mo_ta_viet, m.mo_ta_anh,
         m.nguyen_lieu_viet, m.nguyen_lieu_anh, m.hinh_anh, m.gia, m.ma_danh_muc,
         m.muc_cay, m.che_do_an, m.tinh_trang::text AS tinh_trang, m.hien_thi::text AS hien_thi,
         COALESCE(array_agg(tv.ma_code ORDER BY tv.ma_the_vi)
                  FILTER (WHERE tv.ma_code IS NOT NULL), '{}') AS the_vi
  FROM mon m
  LEFT JOIN mon_the_vi mtv ON mtv.ma_mon = m.ma_mon
  LEFT JOIN the_vi tv ON tv.ma_the_vi = mtv.ma_the_vi
  GROUP BY m.ma_mon
  ORDER BY m.ma_danh_muc, m.ma_mon`

const dongThanhMon = (d) => ({
  maMon: d.ma_mon,
  tenViet: d.ten_viet,
  tenAnh: d.ten_anh,
  moTaViet: d.mo_ta_viet,
  moTaAnh: d.mo_ta_anh,
  nguyenLieuViet: d.nguyen_lieu_viet,
  nguyenLieuAnh: d.nguyen_lieu_anh,
  hinhAnh: d.hinh_anh,
  gia: Number(d.gia), // NUMERIC được driver pg trả về dạng chuỗi
  maDanhMuc: d.ma_danh_muc,
  mucCay: Number(d.muc_cay),
  cheDoAn: d.che_do_an,
  tinhTrang: vaoCode(TINH_TRANG, d.tinh_trang),
  hienThi: vaoCode(HIEN_THI, d.hien_thi),
  theVi: (d.the_vi || []).map((v) => vaoCode(THE_VI, v)),
})

export function taoKhoMenuPg(db) {
  return {
    async layDanhMuc() {
      const { rows } = await db.query('SELECT ma_danh_muc, ten_viet, ten_anh FROM danh_muc ORDER BY ma_danh_muc')
      return rows.map((d) => ({ maDanhMuc: d.ma_danh_muc, tenViet: d.ten_viet, tenAnh: d.ten_anh }))
    },
    async layTatCaMon() {
      const { rows } = await db.query(SQL_MON)
      return rows.map(dongThanhMon)
    },
  }
}

export function taoKhoMenuBoNho({ danhMuc = DANH_MUC_MAU, mon = MON_MAU } = {}) {
  return {
    async layDanhMuc() {
      return structuredClone(danhMuc)
    },
    async layTatCaMon() {
      return structuredClone(mon)
    },
  }
}
