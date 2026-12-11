// CHẠY NHIỀU CÂU SQL TRONG MỘT GIAO DỊCH (BEGIN … COMMIT, lỗi thì ROLLBACK).
//
// Repository nhận `db` có thể là:
//   - pg.Pool (chạy thật): phải mượn MỘT kết nối (pool.connect) cho cả giao dịch,
//     vì mỗi lần pool.query có thể chạy trên một kết nối khác.
//   - PGlite (khi test): có sẵn hàm db.transaction(fn).
// Hàm này che đi sự khác nhau đó: viec(tx) nhận một đối tượng có tx.query(sql, thamSo).

/**
 * @template T
 * @param {any} db
 * @param {(tx: { query: Function }) => Promise<T>} viec
 * @returns {Promise<T>}
 */
export async function giaoDich(db, viec) {
  if (typeof db.connect === 'function') {
    const ketNoi = await db.connect()
    try {
      await ketNoi.query('BEGIN')
      const kq = await viec(ketNoi)
      await ketNoi.query('COMMIT')
      return kq
    } catch (loi) {
      await ketNoi.query('ROLLBACK')
      throw loi
    } finally {
      ketNoi.release() // trả kết nối về pool
    }
  }
  if (typeof db.transaction === 'function') return db.transaction(viec)
  throw new Error('db không hỗ trợ giao dịch')
}
