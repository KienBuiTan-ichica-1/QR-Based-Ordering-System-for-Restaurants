/**
 * ĐỔI DỮ LIỆU Ở RANH GIỚI GIỮA GIAO DIỆN VÀ SERVER.
 *
 * Server (PA3 6.1):  snake_case + enum có dấu     ma_mon, trang_thai: 'Đang làm', the_vi: ['Ngọt']
 * Giao diện:         camelCase  + mã không dấu    maMon,  trangThai: 'DangLam',   theVi: ['Ngot']
 * Mã không dấu dễ so sánh, không lo lỗi chuẩn hoá Unicode ("ọ" có thể là 1 hoặc 2 ký tự),
 * và dùng làm khoá bản dịch được (t(`theVi.${v}`)).
 *
 * Chỉ that.ts và realtime gọi 2 hàm này. Màn hình và mock không cần biết.
 */
const ENUM: Record<string, string> = {
  // thẻ vị (THE_VI.ma_code)
  Cay: 'Cay', 'Ngọt': 'Ngot', Chua: 'Chua', 'Mặn': 'Man',
  // tinh_trang_mon
  'Còn': 'Con', 'Hết': 'Het',
  // trang_thai_mon_trong_don — CSDL viết 'Huỷ' (dấu trên y); nhận cả cách viết 'Hủy'
  'Chờ': 'Cho', 'Đang làm': 'DangLam', Xong: 'Xong', 'Huỷ': 'Huy', 'Hủy': 'Huy',
  // trang_thai_phien
  'Đang phục vụ': 'DangPhucVu', 'Đã chốt': 'DaChot', 'Đã đóng': 'DaDong',
  // trang_thai_hoa_don
  'Chờ thanh toán': 'ChoThanhToan', 'Đã thanh toán': 'DaThanhToan', 'Đã huỷ': 'DaHuy', 'Đã hủy': 'DaHuy',
  // hinh_thuc_tt
  'Tiền mặt': 'TienMat', 'Chuyển khoản': 'ChuyenKhoan',
};
const CACH_VIET_PHU = new Set(['Hủy', 'Đã hủy']);
const ENUM_NGUOC: Record<string, string> = Object.fromEntries(
  Object.entries(ENUM)
    .filter(([coDau]) => !CACH_VIET_PHU.has(coDau))
    .map(([coDau, ma]) => [ma, coDau]),
);

// Chỉ đổi giá trị của các trường enum này (tên trường ở dạng camelCase).
const TRUONG_ENUM = new Set([
  'theVi', 'theViTrung', 'khauVi', 'tinhTrang', 'trangThai', 'trangThaiPhien',
  'hinhThuc', 'hinhThucTt', 'hinhThucKhachChon',
]);

const sangCamel = (s: string) => s.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const sangSnake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function doiGiaTri(giaTri: unknown, bang: Record<string, string>): unknown {
  if (Array.isArray(giaTri)) return giaTri.map((v) => doiGiaTri(v, bang));
  if (typeof giaTri !== 'string') return giaTri;
  return bang[giaTri.normalize('NFC')] ?? giaTri;
}

function doiSau(duLieu: unknown, doiTen: (s: string) => string, bang: Record<string, string>): unknown {
  if (Array.isArray(duLieu)) return duLieu.map((x) => doiSau(x, doiTen, bang));
  if (duLieu === null || typeof duLieu !== 'object') return duLieu;
  const kq: Record<string, unknown> = {};
  for (const [ten, giaTri] of Object.entries(duLieu)) {
    const tenMoi = doiTen(ten);
    kq[tenMoi] = TRUONG_ENUM.has(sangCamel(tenMoi)) ? doiGiaTri(giaTri, bang) : doiSau(giaTri, doiTen, bang);
  }
  return kq;
}

/** JSON từ server → dữ liệu cho giao diện. */
export const doiVao = <T = unknown>(duLieu: unknown) => doiSau(duLieu, sangCamel, ENUM) as T;

/** Dữ liệu của giao diện → JSON gửi server. */
export const doiRa = (duLieu: unknown) => doiSau(duLieu, sangSnake, ENUM_NGUOC);
