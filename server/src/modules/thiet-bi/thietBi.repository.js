// REPOSITORY bảng THIET_BI (PA3 4.2.12) — tầng duy nhất được viết SQL.
//
// Có 2 bản cùng giao diện { lay, tao, datNgonNgu }:
//   - taoKhoThietBiPg(db): dùng PostgreSQL thật. `db` là bất cứ thứ gì có hàm
//     query(sql, thamSo) → { rows } (pg.Pool khi chạy thật, PGlite khi test).
//   - taoKhoThietBiBoNho(): lưu trong RAM, dùng khi chưa có CSDL.
// Tầng trên (middleware, route) không cần biết đang dùng bản nào.
//
// Luôn dùng tham số $1, $2... — KHÔNG ghép chuỗi SQL với dữ liệu khách (chống SQL injection).

export function taoKhoThietBiPg(db) {
  return {
    /** @returns {Promise<{ ngonNgu: 'vi'|'en' } | null>} null nếu token chưa có trong CSDL */
    async lay(token) {
      const { rows } = await db.query('SELECT ngon_ngu FROM thiet_bi WHERE device_token = $1', [token])
      return rows.length ? { ngonNgu: rows[0].ngon_ngu } : null
    },
    async tao(token) {
      await db.query('INSERT INTO thiet_bi (device_token) VALUES ($1) ON CONFLICT DO NOTHING', [token])
    },
    async datNgonNgu(token, ngonNgu) {
      await db.query('UPDATE thiet_bi SET ngon_ngu = $2 WHERE device_token = $1', [token, ngonNgu])
    },
  }
}

export function taoKhoThietBiBoNho() {
  const ds = new Map() // token → { ngonNgu }
  return {
    async lay(token) {
      return ds.has(token) ? { ...ds.get(token) } : null
    },
    async tao(token) {
      if (!ds.has(token)) ds.set(token, { ngonNgu: 'vi' })
    },
    async datNgonNgu(token, ngonNgu) {
      if (ds.has(token)) ds.get(token).ngonNgu = ngonNgu
    },
  }
}
