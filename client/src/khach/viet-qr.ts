/**
 * TẠO NỘI DUNG MÃ QR CHUYỂN KHOẢN THEO CHUẨN VIETQR (NAPAS, dựa trên EMVCo) — dùng ở M07.
 *
 * QR chứa tài khoản + số tiền + mã hoá đơn. Khách mở app ngân hàng quét → app tự điền sẵn.
 * Hệ thống KHÔNG tích hợp cổng thanh toán: thu ngân đối chiếu thủ công rồi bấm xác nhận.
 *
 * Cấu trúc: chuỗi các trường "ID (2 số) + độ dài (2 số) + giá trị"; trường cuối (63) là mã
 * kiểm tra CRC16 của toàn bộ chuỗi phía trước để app ngân hàng phát hiện QR bị hỏng.
 */
const truong = (id: string, giaTri: string) => `${id}${String(giaTri.length).padStart(2, '0')}${giaTri}`;

/** CRC16-CCITT (đa thức 0x1021, giá trị đầu 0xFFFF) — chuẩn EMVCo yêu cầu. */
export function crc16(chuoi: string): string {
  let crc = 0xffff;
  for (let i = 0; i < chuoi.length; i++) {
    crc ^= chuoi.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Nội dung chuyển khoản chỉ nên là chữ không dấu, số, khoảng trắng (app ngân hàng hay lỗi với dấu). */
export const boDau = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, (c) => (c === 'đ' ? 'd' : 'D'))
    .replace(/[^A-Za-z0-9 ]/g, '')
    .slice(0, 25);

export function taoNoiDungVietQR(p: { maNganHang: string; soTaiKhoan: string; soTien: number; noiDung: string }) {
  const nguoiNhan = truong('00', p.maNganHang) + truong('01', p.soTaiKhoan);
  const taiKhoan = truong('00', 'A000000727') + truong('01', nguoiNhan) + truong('02', 'QRIBFTTA');
  const chuoi =
    truong('00', '01') + // phiên bản định dạng
    truong('01', '12') + // 12 = QR "động": dùng một lần, có số tiền
    truong('38', taiKhoan) +
    truong('53', '704') + // tiền Việt Nam
    truong('54', String(Math.round(p.soTien))) +
    truong('58', 'VN') +
    truong('62', truong('08', boDau(p.noiDung))) +
    '6304';
  return chuoi + crc16(chuoi);
}

/**
 * TRA MÃ BIN TỪ TÊN NGÂN HÀNG. Quy ước của nhóm (client/src/lib/banks.ts): cột ngan_hang lưu
 * dạng "970436 - Vietcombank" → lấy 6 số đầu. Dữ liệu cũ chỉ có tên thì tra bảng dưới.
 * Không tra được → M07 chỉ hiện thông tin tài khoản, không vẽ QR (tránh QR sai ngân hàng).
 */
const BIN_THEO_TEN: Record<string, string> = {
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
};

/** "970436 - Vietcombank", "Vietcombank", "MB Bank" → mã BIN; không biết → null. */
export function timMaBin(tenNganHang: string | null | undefined): string | null {
  if (!tenNganHang) return null;
  const dauChuoi = tenNganHang.trim().match(/^(\d{6})(?!\d)/);
  if (dauChuoi) return dauChuoi[1];
  const chu = boDau(tenNganHang).toLowerCase();
  const lienTuc = chu.replace(/ /g, ''); // "MB Bank" → "mbbank"
  const boChuThua = chu.replace(/ngan hang|\bbank\b/g, '').replace(/ /g, ''); // "Ngân hàng BIDV" → "bidv"
  return BIN_THEO_TEN[lienTuc] ?? BIN_THEO_TEN[boChuThua] ?? null;
}

/** "970436 - Vietcombank" → "Vietcombank" (hiện cho khách, bỏ mã BIN). */
export const tenHienThiNganHang = (nganHang: string | null | undefined) => (nganHang || '').replace(/^\d{6}\s*-\s*/, '');
