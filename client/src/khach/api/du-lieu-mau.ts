/**
 * Dữ liệu giả cho mock (bảng MON, DANH_MUC trong PA3) — có sẵn cả tiếng Việt và tiếng Anh.
 * Một số món cố tình THIẾU tiếng Anh (tenEn: null) để thử luật B8: thiếu thì hiện tiếng Việt.
 */
export interface MonMau {
  maMon: number;
  maDanhMuc: number;
  gia: number;
  theVi: string[];
  mucCay: number;
  cheDoAn: string | null;
  tinhTrang: 'Con' | 'Het';
  tenVi: string;
  tenEn: string | null;
  moTaVi: string;
  moTaEn: string | null;
  nguyenLieuVi: string;
  nguyenLieuEn: string | null;
}

export const DANH_MUC = [
  { maDanhMuc: 1, tenVi: 'Món chính', tenEn: 'Main dishes' },
  { maDanhMuc: 2, tenVi: 'Khai vị', tenEn: 'Starters' },
  { maDanhMuc: 3, tenVi: 'Đồ uống', tenEn: 'Drinks' },
];

export const MON: MonMau[] = [
  { maMon: 101, maDanhMuc: 1, gia: 55000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    tenVi: 'Phở bò tái', tenEn: 'Rare beef pho',
    moTaVi: 'Nước dùng hầm xương 12 tiếng', moTaEn: 'Bone broth simmered for 12 hours',
    nguyenLieuVi: 'Bánh phở, bò tái, hành, rau thơm', nguyenLieuEn: 'Rice noodles, rare beef, onion, herbs' },
  { maMon: 102, maDanhMuc: 1, gia: 65000, theVi: ['Cay', 'Man'], mucCay: 2, cheDoAn: null, tinhTrang: 'Con',
    tenVi: 'Bún bò Huế', tenEn: 'Hue spicy beef noodles',
    moTaVi: 'Cay nồng đặc trưng xứ Huế', moTaEn: 'Spicy Hue-style noodle soup',
    nguyenLieuVi: 'Bún, bò, giò heo, sả, ớt', nguyenLieuEn: 'Noodles, beef, pork hock, lemongrass, chili' },
  { maMon: 103, maDanhMuc: 1, gia: 60000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    tenVi: 'Cơm chiên hải sản', tenEn: null, // thiếu tiếng Anh → hiện tiếng Việt
    moTaVi: 'Cơm chiên với tôm, mực', moTaEn: null,
    nguyenLieuVi: 'Cơm, tôm, mực, trứng', nguyenLieuEn: null },
  { maMon: 104, maDanhMuc: 1, gia: 50000, theVi: ['Ngot', 'Man'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    tenVi: 'Đậu hũ sốt cà chua', tenEn: 'Tofu in tomato sauce',
    moTaVi: 'Món chay nhẹ nhàng', moTaEn: 'A light vegetarian dish',
    nguyenLieuVi: 'Đậu hũ, cà chua, hành lá', nguyenLieuEn: 'Tofu, tomato, scallion' },
  { maMon: 201, maDanhMuc: 2, gia: 40000, theVi: ['Ngot', 'Chua'], mucCay: 1, cheDoAn: null, tinhTrang: 'Het', // HẾT → làm mờ
    tenVi: 'Gỏi cuốn', tenEn: 'Fresh spring rolls',
    moTaVi: 'Cuốn tôm thịt, chấm tương', moTaEn: 'Shrimp & pork rolls with peanut sauce',
    nguyenLieuVi: 'Bánh tráng, tôm, thịt, bún, rau', nguyenLieuEn: 'Rice paper, shrimp, pork, noodles, herbs' },
  { maMon: 202, maDanhMuc: 2, gia: 45000, theVi: ['Man'], mucCay: 0, cheDoAn: null, tinhTrang: 'Con',
    tenVi: 'Chả giò', tenEn: 'Fried spring rolls',
    moTaVi: 'Giòn rụm', moTaEn: 'Crispy and golden',
    nguyenLieuVi: 'Thịt heo, khoai môn, bánh tráng', nguyenLieuEn: 'Pork, taro, rice paper' },
  { maMon: 301, maDanhMuc: 3, gia: 30000, theVi: ['Ngot', 'Chua'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    tenVi: 'Trà đào', tenEn: 'Peach tea',
    moTaVi: 'Trà đào cam sả', moTaEn: 'Peach tea with orange and lemongrass',
    nguyenLieuVi: 'Trà, đào, cam, sả', nguyenLieuEn: 'Tea, peach, orange, lemongrass' },
  { maMon: 302, maDanhMuc: 3, gia: 25000, theVi: ['Ngot'], mucCay: 0, cheDoAn: 'Ăn chay', tinhTrang: 'Con',
    tenVi: 'Cà phê sữa đá', tenEn: 'Iced milk coffee',
    moTaVi: 'Cà phê phin truyền thống', moTaEn: 'Traditional Vietnamese drip coffee',
    nguyenLieuVi: 'Cà phê, sữa đặc, đá', nguyenLieuEn: 'Coffee, condensed milk, ice' },
];

/** Bàn giả (khoá là chuỗi trên URL): Bàn 03 đang phục vụ, mã 482915; Bàn 05 chưa mở; Bàn 09 ngừng sử dụng. */
export const BAN: Record<string, { maBan: number; tenBan: string; maPhien: number | null; maTruyCap: string | null; ngungSuDung?: boolean }> = {
  '3': { maBan: 3, tenBan: 'Bàn 03', maPhien: 57, maTruyCap: '482915' },
  '5': { maBan: 5, tenBan: 'Bàn 05', maPhien: null, maTruyCap: null },
  '9': { maBan: 9, tenBan: 'Bàn 09', maPhien: null, maTruyCap: null, ngungSuDung: true },
};

/**
 * Tài khoản nhận tiền MẪU (bảng TAI_KHOAN_NHAN_TIEN). Hoá đơn lưu bản sao (snapshot_*) lúc chốt.
 * Số tài khoản GIẢ — chỉ để thử hiển thị QR, KHÔNG chuyển tiền thật vào đây.
 */
export const TAI_KHOAN_NHAN_TIEN = {
  nganHang: '970436 - Vietcombank',
  soTaiKhoan: '0000000000',
  tenChuTaiKhoan: 'NHA HANG MAU',
};
