// REPOSITORY CHỈ ĐỌC bảng BAN (PA3 4.2.1) — để GET /api/menu?ban= trả 404 khi mã bàn
// trên QR không hợp lệ hoặc bàn đã "Ngừng sử dụng" (PA3 6.2).
//
// Bảng BAN thuộc phần Người A (mở bàn, đổi trạng thái). Phần B chỉ đọc một cột.

export function taoKhoBanPg(db) {
  return {
    /** @returns {Promise<boolean>} bàn có tồn tại và còn sử dụng không */
    async hopLe(maBan) {
      const { rows } = await db.query(
        `SELECT 1 FROM ban WHERE ma_ban = $1 AND trang_thai <> 'Ngừng sử dụng'`,
        [maBan],
      )
      return rows.length > 0
    },
  }
}

// Dữ liệu mẫu khớp db/tam-thoi-phan-B.sql và client/src/api/duLieuMau.js
export function taoKhoBanBoNho(ds = { 3: 'Đang phục vụ', 5: 'Trống', 9: 'Ngừng sử dụng' }) {
  return {
    async hopLe(maBan) {
      return ds[maBan] !== undefined && ds[maBan] !== 'Ngừng sử dụng'
    },
  }
}
