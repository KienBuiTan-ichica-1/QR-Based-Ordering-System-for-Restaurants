// MÔ-ĐUN GỢI Ý MÓN BẰNG AI — phần lõi (B-08; luật F1–F9, N2).
//
// Nguyên tắc quan trọng nhất: KHÔNG TIN AI.
// AI (mô hình ngôn ngữ) có thể bịa ra món không có thật, gợi ý món đã hết,
// trả JSON sai định dạng, hoặc trả quá chậm. Vì vậy server luôn:
//   1. Gọi AI với giới hạn 10 giây (F8).
//   2. Lọc lại từng món AI trả về bằng dữ liệu thật trong CSDL (hàm locGoiY).
//   3. AI lỗi / chậm / lọc xong không còn món nào → dùng gợi ý dự phòng
//      theo thẻ vị, không cần AI (hàm goiYDuPhong).
//
// Tệp này KHÔNG gọi nhà cung cấp AI cụ thể nào. Hàm goiAI được truyền từ ngoài
// vào (kỹ thuật "dependency injection"), nên:
//   - đổi nhà cung cấp AI không phải sửa tệp này;
//   - khi kiểm thử, truyền vào một hàm giả trả dữ liệu bậy / lỗi / chậm (B-10).
//
// Ngân sách theo PA2 F1: "ngân sách tối đa MỖI MÓN" → món nào giá > ngân sách thì loại.

export const SO_MON_GOI_Y_TOI_DA = 5
export const THOI_GIAN_CHO_AI_MS = 10_000
const DO_DAI_LY_DO_TOI_DA = 200

/** Món còn bán được: đang Hiện và còn Còn hàng. */
const conBan = (mon) => mon.tinhTrang === 'Con' && mon.hienThi === 'Hien'

/** Đúng chế độ ăn khách yêu cầu (không yêu cầu thì món nào cũng được). */
// So sánh sau khi chuẩn hoá Unicode (NFC): "Ăn chay" gõ trên điện thoại và "Ăn chay" trong CSDL
// có thể khác nhau ở cách lưu dấu dù nhìn giống hệt.
const chuan = (s) => String(s).normalize('NFC').trim().toLowerCase()
const dungCheDoAn = (mon, cheDoAn) => !cheDoAn || (mon.cheDoAn != null && chuan(mon.cheDoAn) === chuan(cheDoAn))

/** Giá món không vượt ngân sách tối đa mỗi món (không nhập ngân sách thì món nào cũng được). */
const trongNganSach = (mon, nganSach) => !nganSach || mon.gia <= nganSach

/** Khách đã chọn ít nhất một tiêu chí chưa (PA2 U006 kịch bản phụ 2a)? */
export const coTieuChi = (yeuCau) =>
  Boolean(yeuCau.theVi?.length || yeuCau.cheDoAn || yeuCau.nganSach || yeuCau.ghiChu?.trim())

/**
 * Lọc lại kết quả AI bằng dữ liệu thật.
 * @param {unknown} ketQuaAI  dữ liệu AI trả về, mong đợi dạng [{ maMon, lyDo }] nhưng có thể là bất cứ thứ gì
 * @param {Array} dsMon       danh sách món lấy từ CSDL
 * @param {{ nganSach?: number, cheDoAn?: string|null }} yeuCau
 * @returns {Array<{ maMon: number, lyDo: string }>}
 */
export function locGoiY(ketQuaAI, dsMon, yeuCau = {}) {
  if (!Array.isArray(ketQuaAI)) return [] // AI trả sai định dạng → coi như không gợi ý gì

  const monTheoMa = new Map(dsMon.map((m) => [m.maMon, m]))
  const daChon = new Set()
  const ketQua = []

  for (const goiY of ketQuaAI) {
    if (ketQua.length >= SO_MON_GOI_Y_TOI_DA) break
    const maMon = Number(goiY?.maMon)
    const mon = monTheoMa.get(maMon)

    if (!mon) continue // món AI bịa ra, không có trong thực đơn
    if (daChon.has(maMon)) continue // AI gợi ý trùng
    if (!conBan(mon)) continue // món Hết hoặc đang Ẩn
    if (!dungCheDoAn(mon, yeuCau.cheDoAn)) continue
    if (!trongNganSach(mon, yeuCau.nganSach)) continue // đắt hơn ngân sách mỗi món

    daChon.add(maMon)
    ketQua.push({
      maMon,
      // Lý do do AI viết: chỉ nhận chuỗi, cắt bớt nếu quá dài.
      lyDo: typeof goiY.lyDo === 'string' ? goiY.lyDo.trim().slice(0, DO_DAI_LY_DO_TOI_DA) : '',
    })
  }
  return ketQua
}

/**
 * Gợi ý dự phòng KHÔNG dùng AI (F8): xếp món theo số thẻ vị trùng với khẩu vị khách.
 * @param {Array} dsMon
 * @param {{ theVi?: string[], nganSach?: number, cheDoAn?: string|null }} yeuCau
 */
export function goiYDuPhong(dsMon, yeuCau = {}) {
  const khauVi = yeuCau.theVi || []
  const ungVien = dsMon
    .filter((m) => conBan(m) && dungCheDoAn(m, yeuCau.cheDoAn) && trongNganSach(m, yeuCau.nganSach))
    .map((m) => ({ mon: m, diem: m.theVi.filter((v) => khauVi.includes(v)).length }))
    .filter((x) => khauVi.length === 0 || x.diem > 0)
    .sort((a, b) => b.diem - a.diem || a.mon.gia - b.mon.gia) // trùng nhiều thẻ trước, rẻ hơn trước

  return ungVien.slice(0, SO_MON_GOI_Y_TOI_DA).map(({ mon }) => {
    const trung = mon.theVi.filter((v) => khauVi.includes(v))
    // lyDo để trống phần chữ: giao diện tự ghép câu theo ngôn ngữ từ mã thẻ vị.
    return { maMon: mon.maMon, lyDo: '', theViTrung: trung }
  })
}

/**
 * Chạy một việc bất đồng bộ nhưng chỉ chờ tối đa `ms` mili-giây.
 * Hết giờ thì báo lỗi HET_GIO và ra hiệu huỷ request (AbortSignal) để không tốn tài nguyên.
 * @param {(signal: AbortSignal) => Promise<any>} viec
 */
export async function chayCoHanGio(viec, ms = THOI_GIAN_CHO_AI_MS) {
  const boHuy = new AbortController()
  let henGio
  const hetGio = new Promise((_, reject) => {
    henGio = setTimeout(() => {
      boHuy.abort()
      reject(Object.assign(new Error('AI phản hồi quá lâu'), { ma: 'HET_GIO' }))
    }, ms)
  })
  try {
    return await Promise.race([viec(boHuy.signal), hetGio])
  } finally {
    clearTimeout(henGio) // xong sớm thì tắt hẹn giờ
  }
}

/**
 * Hàm chính mà route POST /api/ai/goi-y sẽ gọi.
 * @param {object} yeuCau  { theVi, cheDoAn, nganSach, ghiChu } khách gửi lên (đã kiểm tra bằng zod/joi)
 * @param {object} phuThuoc
 * @param {Array} phuThuoc.dsMon   thực đơn lấy từ CSDL
 * @param {(yeuCau, dsMon, signal) => Promise<unknown>} phuThuoc.goiAI  hàm gọi nhà cung cấp AI
 * @param {(loi: Error) => void} [phuThuoc.ghiLog]  ghi log lỗi (N9) — KHÔNG ghi nội dung khách nhập (N10)
 * @returns {Promise<{ goiY: Array, duPhong: boolean }>}
 */
export async function goiYMon(yeuCau, { dsMon, goiAI, ghiLog = () => {} }) {
  try {
    const ketQuaAI = await chayCoHanGio((signal) => goiAI(yeuCau, dsMon, signal))
    const goiY = locGoiY(ketQuaAI, dsMon, yeuCau)
    if (goiY.length > 0) return { goiY, duPhong: false }
    // AI trả về toàn món không hợp lệ → vẫn có gợi ý cho khách bằng dự phòng.
  } catch (loi) {
    ghiLog(loi) // chỉ ghi loại lỗi, không ghi yeuCau.ghiChu của khách
  }
  return { goiY: goiYDuPhong(dsMon, yeuCau), duPhong: true }
}
