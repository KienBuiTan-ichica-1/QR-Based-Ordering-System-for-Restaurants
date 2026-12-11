// TẠO NỘI DUNG MÃ QR CHUYỂN KHOẢN THEO CHUẨN VIETQR (NAPAS, dựa trên EMVCo).
//
// Màn M07 dùng: QR chứa tài khoản + số tiền + mã hoá đơn (PA3 mục 5, M07).
// Khách mở app ngân hàng quét QR → app tự điền sẵn người nhận, số tiền, nội dung.
// Hệ thống KHÔNG tích hợp cổng thanh toán: thu ngân đối chiếu thủ công rồi bấm xác nhận.
//
// Cấu trúc: chuỗi các trường "ID (2 số) + độ dài (2 số) + giá trị", trường cuối (63) là mã
// kiểm tra CRC16 của toàn bộ chuỗi phía trước để app ngân hàng phát hiện QR bị hỏng.

/** Một trường TLV: id + độ dài 2 chữ số + giá trị */
const truong = (id, giaTri) => `${id}${String(giaTri.length).padStart(2, '0')}${giaTri}`

/** CRC16-CCITT (đa thức 0x1021, giá trị đầu 0xFFFF) — chuẩn EMVCo yêu cầu. */
export function crc16(chuoi) {
  let crc = 0xffff
  for (let i = 0; i < chuoi.length; i++) {
    crc ^= chuoi.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Nội dung chuyển khoản chỉ nên là chữ không dấu, số, khoảng trắng (app ngân hàng hay lỗi với dấu). */
export const boDau = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, (c) => (c === 'đ' ? 'd' : 'D'))
    .replace(/[^A-Za-z0-9 ]/g, '')
    .slice(0, 25)

/**
 * @param {object} p
 * @param {string} p.maNganHang  mã BIN 6 số của ngân hàng (vd 970436 = Vietcombank)
 * @param {string} p.soTaiKhoan
 * @param {number} p.soTien      VNĐ, số nguyên
 * @param {string} p.noiDung     vd "HD5001"
 * @returns {string} chuỗi đưa vào thư viện vẽ QR
 */
export function taoNoiDungVietQR({ maNganHang, soTaiKhoan, soTien, noiDung }) {
  const nguoiNhan = truong('00', maNganHang) + truong('01', soTaiKhoan)
  const taiKhoan = truong('00', 'A000000727') + truong('01', nguoiNhan) + truong('02', 'QRIBFTTA')
  const chuoi =
    truong('00', '01') + // phiên bản định dạng
    truong('01', '12') + // 12 = QR "động": dùng cho một lần, có số tiền
    truong('38', taiKhoan) +
    truong('53', '704') + // tiền Việt Nam
    truong('54', String(Math.round(soTien))) +
    truong('58', 'VN') +
    truong('62', truong('08', boDau(noiDung))) +
    '6304'
  return chuoi + crc16(chuoi)
}

// ---------------------------------------------------------------------------
// TRA MÃ BIN TỪ TÊN NGÂN HÀNG
// Mã VietQR cần mã BIN 6 số của ngân hàng. PA3 chỉ có cột ngan_hang (chữ).
// Quy ước của nhóm (nhánh develop, client/src/lib/banks.ts): quản lý chọn ngân hàng từ danh sách,
// cột ngan_hang lưu dạng "970436 - Vietcombank" → lấy 6 số đầu là mã BIN.
// Nếu chỉ có tên (dữ liệu cũ, nhập tay) thì tra bảng dưới đây
// (danh sách đầy đủ: https://api.vietqr.io/v2/banks). Không tra được → M07 chỉ hiện
// thông tin tài khoản để khách tự nhập, không vẽ QR (tránh QR sai ngân hàng).
const BIN_THEO_TEN = {
  vietcombank: '970436', vcb: '970436',
  vietinbank: '970415', ctg: '970415',
  bidv: '970418',
  agribank: '970405',
  mb: '970422', mbbank: '970422',
  techcombank: '970407', tcb: '970407',
  acb: '970416',
  vpbank: '970432',
  tpbank: '970423',
  sacombank: '970403', stb: '970403',
}

/** "970436 - Vietcombank", "Vietcombank", "MB Bank" → mã BIN; không biết → null. */
export function timMaBin(tenNganHang) {
  if (!tenNganHang) return null
  const dauChuoi = tenNganHang.trim().match(/^(\d{6})(?!\d)/) // "970436 - Vietcombank" hoặc "970436"
  if (dauChuoi) return dauChuoi[1]
  const chu = boDau(tenNganHang).toLowerCase()
  const lienTuc = chu.replace(/ /g, '') // "MB Bank" → "mbbank"; "Vietcombank" giữ nguyên
  const boChuThua = chu.replace(/ngan hang|\bbank\b/g, '').replace(/ /g, '') // "Ngân hàng BIDV" → "bidv"
  return BIN_THEO_TEN[lienTuc] ?? BIN_THEO_TEN[boChuThua] ?? null
}

/** "970436 - Vietcombank" → "Vietcombank" (để hiện cho khách, bỏ mã BIN). */
export const tenHienThiNganHang = (nganHang) => (nganHang || '').replace(/^\d{6}\s*-\s*/, '')
