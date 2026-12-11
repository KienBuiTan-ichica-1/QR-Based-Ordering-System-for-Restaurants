// ĐỔI DỮ LIỆU Ở RANH GIỚI GIỮA GIAO DIỆN VÀ SERVER.
//
// Server (PA3 mục 6.1) dùng:
//   - tên trường snake_case trùng tên cột:  ma_mon, don_gia_luc_dat, so_luot_con_lai
//   - giá trị enum có dấu như CSDL:        'Đang làm', 'Chờ thanh toán', 'Ngọt'
// Code giao diện dùng:
//   - tên trường camelCase:                 maMon, donGiaLucDat, soLuotConLai
//   - mã enum không dấu:                    'DangLam', 'ChoThanhToan', 'Ngot'
//     (dễ so sánh, không lo lỗi chuẩn hoá Unicode, dùng làm tên class CSS và khoá i18n được)
//
// Chỉ api/that.js và realtime gọi 2 hàm doiVao / doiRa. Màn hình và mock không cần biết.

/** Giá trị enum có dấu → mã trong code. Các giá trị không trùng nhau nên dùng chung một bảng. */
const ENUM = {
  // thẻ vị (THE_VI.ma_code)
  Cay: 'Cay', 'Ngọt': 'Ngot', Chua: 'Chua', 'Mặn': 'Man',
  // tinh_trang_mon
  'Còn': 'Con', 'Hết': 'Het',
  // trang_thai_mon_trong_don
  'Chờ': 'Cho', 'Đang làm': 'DangLam', Xong: 'Xong', 'Huỷ': 'Huy', 'Hủy': 'Huy',
  // trang_thai_phien
  'Đang phục vụ': 'DangPhucVu', 'Đã chốt': 'DaChot', 'Đã đóng': 'DaDong',
  // trang_thai_hoa_don
  'Chờ thanh toán': 'ChoThanhToan', 'Đã thanh toán': 'DaThanhToan', 'Đã huỷ': 'DaHuy', 'Đã hủy': 'DaHuy',
  // hinh_thuc_tt
  'Tiền mặt': 'TienMat', 'Chuyển khoản': 'ChuyenKhoan',
}
const ENUM_NGUOC = Object.fromEntries(
  Object.entries(ENUM).filter(([coDau]) => !['Hủy', 'Đã hủy'].includes(coDau)).map(([coDau, ma]) => [ma, coDau]),
)

// Chỉ đổi giá trị của các trường enum này (tên trường đã ở dạng camelCase).
const TRUONG_ENUM = new Set([
  'theVi', 'theViTrung', 'khauVi', 'tinhTrang', 'trangThai', 'trangThaiPhien',
  'hinhThuc', 'hinhThucTt', 'hinhThucKhachChon',
])

const sangCamel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())
const sangSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)

function doiGiaTri(giaTri, bang) {
  if (Array.isArray(giaTri)) return giaTri.map((v) => doiGiaTri(v, bang))
  if (typeof giaTri !== 'string') return giaTri
  return bang[giaTri.normalize('NFC')] ?? giaTri
}

function doiSau(duLieu, doiTen, bang) {
  if (Array.isArray(duLieu)) return duLieu.map((x) => doiSau(x, doiTen, bang))
  if (duLieu === null || typeof duLieu !== 'object') return duLieu
  const kq = {}
  for (const [ten, giaTri] of Object.entries(duLieu)) {
    const tenMoi = doiTen(ten)
    const tenCamel = sangCamel(tenMoi)
    kq[tenMoi] = TRUONG_ENUM.has(tenCamel) ? doiGiaTri(giaTri, bang) : doiSau(giaTri, doiTen, bang)
  }
  return kq
}

/** JSON từ server → dữ liệu cho giao diện. */
export const doiVao = (duLieu) => doiSau(duLieu, sangCamel, ENUM)

/** Dữ liệu của giao diện → JSON gửi server. */
export const doiRa = (duLieu) => doiSau(duLieu, sangSnake, ENUM_NGUOC)
