// Dữ liệu giả cho mock. Cấu trúc giống bảng MON, DANH_MUC trong PA3,
// nhưng có sẵn cả tiếng Việt (_vi) và tiếng Anh (_en) để mock tự chọn.
// Một số món cố tình THIẾU tiếng Anh (ten_en: null) để thử luật B8:
// thiếu tiếng Anh thì hiển thị tiếng Việt.
//
// Giữ KHỚP với server/src/modules/menu/duLieuMau.js và db/tam-thoi-phan-B.sql.

export const DANH_MUC = [
  { maDanhMuc: 1, ten_vi: 'Món chính', ten_en: 'Main dishes' },
  { maDanhMuc: 2, ten_vi: 'Khai vị', ten_en: 'Starters' },
  { maDanhMuc: 3, ten_vi: 'Đồ uống', ten_en: 'Drinks' },
]

export const MON = [
  {
    maMon: 101, maDanhMuc: 1, gia: 55000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    ten_vi: 'Phở bò tái', ten_en: 'Rare beef pho',
    moTa_vi: 'Nước dùng hầm xương 12 tiếng', moTa_en: 'Bone broth simmered for 12 hours',
    nguyenLieu_vi: 'Bánh phở, bò tái, hành, rau thơm', nguyenLieu_en: 'Rice noodles, rare beef, onion, herbs',
  },
  {
    maMon: 102, maDanhMuc: 1, gia: 65000, theVi: ['Cay', 'Man'], mucCay: 2, cheDoAn: null, tinhTrang: 'Con',
    ten_vi: 'Bún bò Huế', ten_en: 'Hue spicy beef noodles',
    moTa_vi: 'Cay nồng đặc trưng xứ Huế', moTa_en: 'Spicy Hue-style noodle soup',
    nguyenLieu_vi: 'Bún, bò, giò heo, sả, ớt', nguyenLieu_en: 'Noodles, beef, pork hock, lemongrass, chili',
  },
  {
    maMon: 103, maDanhMuc: 1, gia: 60000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    ten_vi: 'Cơm chiên hải sản', ten_en: null, // thiếu tiếng Anh → hiện tiếng Việt
    moTa_vi: 'Cơm chiên với tôm, mực', moTa_en: null,
    nguyenLieu_vi: 'Cơm, tôm, mực, trứng', nguyenLieu_en: null,
  },
  {
    maMon: 104, maDanhMuc: 1, gia: 50000, theVi: ['Ngot', 'Man'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    ten_vi: 'Đậu hũ sốt cà chua', ten_en: 'Tofu in tomato sauce',
    moTa_vi: 'Món chay nhẹ nhàng', moTa_en: 'A light vegetarian dish',
    nguyenLieu_vi: 'Đậu hũ, cà chua, hành lá', nguyenLieu_en: 'Tofu, tomato, scallion',
  },
  {
    maMon: 201, maDanhMuc: 2, gia: 40000, theVi: ['Ngot', 'Chua'], mucCay: 1, cheDoAn: null, tinhTrang: 'Het', // món HẾT → làm mờ
    ten_vi: 'Gỏi cuốn', ten_en: 'Fresh spring rolls',
    moTa_vi: 'Cuốn tôm thịt, chấm tương', moTa_en: 'Shrimp & pork rolls with peanut sauce',
    nguyenLieu_vi: 'Bánh tráng, tôm, thịt, bún, rau', nguyenLieu_en: 'Rice paper, shrimp, pork, noodles, herbs',
  },
  {
    maMon: 202, maDanhMuc: 2, gia: 45000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    ten_vi: 'Chả giò', ten_en: 'Fried spring rolls',
    moTa_vi: 'Giòn rụm', moTa_en: 'Crispy and golden',
    nguyenLieu_vi: 'Thịt heo, khoai môn, bánh tráng', nguyenLieu_en: 'Pork, taro, rice paper',
  },
  {
    maMon: 301, maDanhMuc: 3, gia: 30000, theVi: ['Ngot', 'Chua'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    ten_vi: 'Trà đào', ten_en: 'Peach tea',
    moTa_vi: 'Trà đào cam sả', moTa_en: 'Peach tea with orange and lemongrass',
    nguyenLieu_vi: 'Trà, đào, cam, sả', nguyenLieu_en: 'Tea, peach, orange, lemongrass',
  },
  {
    maMon: 302, maDanhMuc: 3, gia: 25000, theVi: ['Ngot'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    ten_vi: 'Cà phê sữa đá', ten_en: 'Iced milk coffee',
    moTa_vi: 'Cà phê phin truyền thống', moTa_en: 'Traditional Vietnamese drip coffee',
    nguyenLieu_vi: 'Cà phê, sữa đặc, đá', nguyenLieu_en: 'Coffee, condensed milk, ice',
  },
]

// Bàn giả: Bàn 03 đang phục vụ với mã 482915; Bàn 05 chưa mở; Bàn 09 ngừng sử dụng (QR hỏng).
export const BAN = {
  3: { tenBan: 'Bàn 03', maPhien: 57, maTruyCap: '482915' },
  5: { tenBan: 'Bàn 05', maPhien: null, maTruyCap: null },
  9: { tenBan: 'Bàn 09', maPhien: null, maTruyCap: null, ngungSuDung: true },
}

// Tài khoản nhận tiền MẪU (bảng TAI_KHOAN_NHAN_TIEN, do quản lý nhập ở M12).
// Hoá đơn lưu bản sao (snapshot_*) lúc chốt đơn (PA3 4.2.8).
// Số tài khoản giả — CHỈ để thử hiển thị QR, KHÔNG chuyển tiền thật vào đây.
export const TAI_KHOAN_NHAN_TIEN = {
  nganHang: '970436 - Vietcombank', // cùng dạng với dữ liệu mẫu của nhóm (db/seeds trên develop)
  soTaiKhoan: '0000000000',
  tenChuTaiKhoan: 'NHA HANG MAU',
}
