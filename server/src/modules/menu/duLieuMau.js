// Dữ liệu mẫu cho bản "trong bộ nhớ" (khi chưa có CSDL). Khớp với db/tam-thoi-phan-B.sql
// và client/src/api/duLieuMau.js — sửa chỗ này thì sửa cả hai chỗ kia.

export const DANH_MUC_MAU = [
  { maDanhMuc: 1, tenViet: 'Món chính', tenAnh: 'Main dishes' },
  { maDanhMuc: 2, tenViet: 'Khai vị', tenAnh: 'Starters' },
  { maDanhMuc: 3, tenViet: 'Đồ uống', tenAnh: 'Drinks' },
]

const mon = (o) => ({
  moTaViet: null, moTaAnh: null, nguyenLieuViet: null, nguyenLieuAnh: null, hinhAnh: null,
  mucCay: 0, cheDoAn: null, tinhTrang: 'Con', hienThi: 'Hien', theVi: [], ...o,
})

export const MON_MAU = [
  mon({ maMon: 101, tenViet: 'Phở bò tái', tenAnh: 'Rare beef pho', gia: 55000, maDanhMuc: 1, theVi: ['Man'],
    moTaViet: 'Nước dùng hầm xương 12 tiếng', moTaAnh: 'Bone broth simmered for 12 hours',
    nguyenLieuViet: 'Bánh phở, bò tái, hành, rau thơm', nguyenLieuAnh: 'Rice noodles, rare beef, onion, herbs' }),
  mon({ maMon: 102, tenViet: 'Bún bò Huế', tenAnh: 'Hue spicy beef noodles', gia: 65000, maDanhMuc: 1, mucCay: 2,
    theVi: ['Cay', 'Man'], moTaViet: 'Cay nồng đặc trưng xứ Huế', moTaAnh: 'Spicy Hue-style noodle soup',
    nguyenLieuViet: 'Bún, bò, giò heo, sả, ớt', nguyenLieuAnh: 'Noodles, beef, pork hock, lemongrass, chili' }),
  mon({ maMon: 103, tenViet: 'Cơm chiên hải sản', tenAnh: null, gia: 60000, maDanhMuc: 1, theVi: ['Man'],
    moTaViet: 'Cơm chiên với tôm, mực', nguyenLieuViet: 'Cơm, tôm, mực, trứng' }),
  mon({ maMon: 104, tenViet: 'Đậu hũ sốt cà chua', tenAnh: 'Tofu in tomato sauce', gia: 50000, maDanhMuc: 1,
    cheDoAn: 'Ăn chay', theVi: ['Ngot', 'Man'], moTaViet: 'Món chay nhẹ nhàng', moTaAnh: 'A light vegetarian dish',
    nguyenLieuViet: 'Đậu hũ, cà chua, hành lá', nguyenLieuAnh: 'Tofu, tomato, scallion' }),
  mon({ maMon: 201, tenViet: 'Gỏi cuốn', tenAnh: 'Fresh spring rolls', gia: 40000, maDanhMuc: 2, mucCay: 1,
    tinhTrang: 'Het', theVi: ['Ngot', 'Chua'], moTaViet: 'Cuốn tôm thịt, chấm tương',
    moTaAnh: 'Shrimp & pork rolls with peanut sauce' }),
  mon({ maMon: 202, tenViet: 'Chả giò', tenAnh: 'Fried spring rolls', gia: 45000, maDanhMuc: 2, theVi: ['Man'],
    moTaViet: 'Giòn rụm', moTaAnh: 'Crispy and golden' }),
  mon({ maMon: 203, tenViet: 'Món đang ẩn', tenAnh: 'Hidden dish', gia: 10000, maDanhMuc: 2, hienThi: 'An' }),
  mon({ maMon: 301, tenViet: 'Trà đào', tenAnh: 'Peach tea', gia: 30000, maDanhMuc: 3, cheDoAn: 'Ăn chay',
    theVi: ['Ngot', 'Chua'], moTaViet: 'Trà đào cam sả', moTaAnh: 'Peach tea with orange and lemongrass' }),
  mon({ maMon: 302, tenViet: 'Cà phê sữa đá', tenAnh: 'Iced milk coffee', gia: 25000, maDanhMuc: 3,
    cheDoAn: 'Ăn chay', theVi: ['Ngot'], moTaViet: 'Cà phê phin truyền thống',
    moTaAnh: 'Traditional Vietnamese drip coffee' }),
]
