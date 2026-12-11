// GIỚI HẠN LƯỢT AI (F9): mặc định 20 lượt mỗi 24 giờ cho mỗi thiết bị.
//
// Hai lớp:
//   1. Theo thiết bị: lưu CSDL (LUOT_HOI_AI) → khởi động lại server vẫn nhớ.
//   2. Theo địa chỉ IP: đếm TẠM trong RAM (PA3 4.2.14 + N10: không lưu IP vào CSDL,
//      không gắn IP với token). Lớp này chặn người cố xoá cookie để lấy token mới.
//      Cả quán dùng chung wifi thì cùng một IP, nên mức IP phải cao hơn nhiều (mặc định 60).
//
// Cả "gợi ý" lẫn "hỏi đáp" đều trừ lượt (cùng gọi AI). Câu hỏi dị ứng trả lời cố định,
// không gọi AI nên KHÔNG trừ lượt.
import { LoiApp } from '../../middleware/loi.js'

const MOT_NGAY_MS = 24 * 60 * 60 * 1000

/**
 * @param {object} p
 * @param {{ ghiNeuCon: Function, daDung: Function }} p.khoLuot
 * @param {number} p.toiDaThietBi
 * @param {number} p.toiDaIp
 * @param {() => number} [p.bayGio]  truyền vào để test tua thời gian được
 */
export function taoGioiHanLuot({ khoLuot, toiDaThietBi, toiDaIp, bayGio = () => Date.now() }) {
  const luotIp = new Map() // ip → [thời điểm (ms), ...] trong 24 giờ gần nhất

  const luotCuaIp = (ip) => {
    const ds = (luotIp.get(ip) || []).filter((t) => t > bayGio() - MOT_NGAY_MS)
    if (ds.length) luotIp.set(ip, ds)
    else luotIp.delete(ip) // không giữ IP lâu hơn cần thiết
    return ds
  }

  return {
    /** Số lượt còn lại của thiết bị (để M04/M05 hiển thị). */
    async conLai(token) {
      return Math.max(0, toiDaThietBi - (await khoLuot.daDung(token)))
    },

    /**
     * Trừ 1 lượt. Hết lượt → ném lỗi 429 HET_LUOT_AI.
     * @returns {Promise<number>} số lượt còn lại sau khi trừ
     */
    async dungLuot(token, ip) {
      if (luotCuaIp(ip).length >= toiDaIp) {
        throw new LoiApp(429, 'HET_LUOT_AI', 'Mạng này đã dùng hết lượt AI trong 24 giờ', { so_luot_con_lai: 0 })
      }
      const daDung = await khoLuot.ghiNeuCon(token, toiDaThietBi)
      if (daDung === null) {
        throw new LoiApp(429, 'HET_LUOT_AI', 'Thiết bị đã dùng hết lượt AI trong 24 giờ', { so_luot_con_lai: 0 })
      }
      luotIp.set(ip, [...luotCuaIp(ip), bayGio()])
      return toiDaThietBi - daDung
    },

    /** Dọn bộ đếm IP (index.js gọi định kỳ cùng lúc dọn bảng LUOT_HOI_AI). */
    donDep() {
      for (const ip of [...luotIp.keys()]) luotCuaIp(ip)
    },
  }
}
