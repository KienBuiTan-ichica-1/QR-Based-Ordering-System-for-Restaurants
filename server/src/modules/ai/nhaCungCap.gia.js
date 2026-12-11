// B-10: AI GIẢ — thay AI thật khi phát triển/kiểm thử, không tốn tiền, không cần mạng.
//
// Có 4 chế độ (AI_GIA_CHE_DO trong .env) để thử đủ tình huống xấu:
//   binh-thuong : trả gợi ý hợp lý, NHƯNG cố tình lẫn 1 món bịa (9999) và 1 món đã Hết
//                 → để thấy server lọc bỏ đúng.
//   du-lieu-bay : trả dữ liệu sai định dạng → server phải chuyển sang gợi ý dự phòng.
//   loi         : ném lỗi như khi mất mạng / hết tiền API → dự phòng.
//   cham        : chờ 15 giây (quá hạn 10 giây) → server huỷ và dùng dự phòng.

import { raApi, THE_VI } from '../menu/giaTri.js'

const cho = (ms, signal) =>
  new Promise((resolve, reject) => {
    const hen = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(hen)
      reject(Object.assign(new Error('Đã huỷ'), { ma: 'HUY' }))
    })
  })

export function taoNhaCungCapGia({ cheDo = 'binh-thuong', thoiGianCham = 15_000 } = {}) {
  async function truocKhiTra(signal) {
    if (cheDo === 'loi') throw Object.assign(new Error('AI giả: lỗi kết nối'), { ma: 'AI_GIA_LOI' })
    if (cheDo === 'cham') await cho(thoiGianCham, signal)
    else await cho(300, signal) // giả độ trễ mạng nhỏ cho giống thật
  }

  return {
    async goiYMon(yeuCau, dsMon, signal) {
      await truocKhiTra(signal)
      if (cheDo === 'du-lieu-bay') return { day: 'không phải mảng' }

      const en = yeuCau.ngonNgu === 'en'
      const khauVi = yeuCau.theVi || []
      const hop = dsMon.filter((m) => khauVi.length === 0 || m.theVi.some((v) => khauVi.includes(v)))
      return [
        { maMon: 9999, lyDo: 'Món bịa — server phải loại' },
        ...hop.map((m) => ({
          maMon: m.maMon,
          lyDo: `${en ? '(fake AI) Matches your taste' : '(AI giả) Hợp khẩu vị'}: ${m.theVi.map((v) => raApi(THE_VI, v)).join(', ')}`,
        })),
      ]
    },

    async hoiDap(cauHoi, mon, ngonNgu, signal) {
      await truocKhiTra(signal)
      if (cheDo === 'du-lieu-bay') return 12345 // không phải chuỗi
      const ten = ngonNgu === 'en' && mon.tenAnh ? mon.tenAnh : mon.tenViet
      return ngonNgu === 'en'
        ? `(fake AI) You asked about "${ten}". Spice level ${mon.mucCay}/3. Please ask our staff for more details.`
        : `(AI giả) Bạn hỏi về món "${ten}". Mức cay ${mon.mucCay}/3. Bạn hỏi nhân viên để biết thêm chi tiết nhé.`
    },
  }
}
