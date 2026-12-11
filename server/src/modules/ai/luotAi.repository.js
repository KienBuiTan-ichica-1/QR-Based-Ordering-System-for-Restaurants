// REPOSITORY bảng LUOT_HOI_AI (PA3 4.2.14): mỗi lượt hỏi AI là MỘT DÒNG (device_token, thoi_gian).
// Số lượt đã dùng = số dòng của thiết bị trong 24 GIỜ GẦN NHẤT (không phải "hôm nay").
//
// Khó ở chỗ: "đếm rồi thêm" là 2 câu SQL. Nếu khách bấm 2 lần cùng lúc khi đang có 19 lượt,
// cả hai yêu cầu cùng đếm thấy 19 < 20 rồi cùng thêm → thành 21 lượt (lỗi "race condition").
// Cách chống: chạy trong giao dịch và khoá theo thiết bị (pg_advisory_xact_lock). Yêu cầu thứ hai
// phải chờ yêu cầu thứ nhất COMMIT xong mới được đếm, nên sẽ thấy 20 và bị từ chối.
// Khoá tự nhả khi giao dịch kết thúc.
import { giaoDich } from '../../db/giaoDich.js'

const MOT_NGAY = "INTERVAL '24 hours'"

export function taoKhoLuotAiPg(db) {
  return {
    /**
     * Ghi 1 lượt NẾU trong 24 giờ qua thiết bị dùng chưa tới `toiDa`.
     * @returns {Promise<number|null>} số lượt đã dùng SAU khi ghi, hoặc null nếu đã hết lượt
     */
    async ghiNeuCon(token, toiDa) {
      return giaoDich(db, async (tx) => {
        await tx.query('SELECT pg_advisory_xact_lock(hashtext($1))', [token])
        const { rows } = await tx.query(
          `SELECT count(*)::int AS n FROM luot_hoi_ai
           WHERE device_token = $1 AND thoi_gian > NOW() - ${MOT_NGAY}`,
          [token],
        )
        const daDung = rows[0].n
        if (daDung >= toiDa) return null
        await tx.query('INSERT INTO luot_hoi_ai (device_token) VALUES ($1)', [token])
        return daDung + 1
      })
    },

    async daDung(token) {
      const { rows } = await db.query(
        `SELECT count(*)::int AS n FROM luot_hoi_ai
         WHERE device_token = $1 AND thoi_gian > NOW() - ${MOT_NGAY}`,
        [token],
      )
      return rows[0].n
    },

    /** Xoá các dòng cũ hơn 24 giờ (PA3 4.2.14: "xoá định kỳ"). index.js gọi mỗi giờ. */
    async donDep() {
      await db.query(`DELETE FROM luot_hoi_ai WHERE thoi_gian <= NOW() - ${MOT_NGAY}`)
    },
  }
}

/** Bản trong RAM. `bayGio` truyền vào để test "tua" thời gian được. */
export function taoKhoLuotAiBoNho({ bayGio = () => Date.now() } = {}) {
  const MOT_NGAY_MS = 24 * 60 * 60 * 1000
  const luot = new Map() // token → [thời điểm (ms), ...]
  const conHan = (token) => (luot.get(token) || []).filter((t) => t > bayGio() - MOT_NGAY_MS)

  return {
    async ghiNeuCon(token, toiDa) {
      const ds = conHan(token)
      if (ds.length >= toiDa) return null
      ds.push(bayGio())
      luot.set(token, ds)
      return ds.length
    },
    async daDung(token) {
      return conHan(token).length
    },
    async donDep() {
      for (const token of luot.keys()) {
        const ds = conHan(token)
        if (ds.length) luot.set(token, ds)
        else luot.delete(token)
      }
    },
  }
}
