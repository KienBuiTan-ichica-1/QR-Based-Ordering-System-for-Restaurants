/**
 * Chuỗi tiếng Việt của giao diện khách (B-06, luật N8).
 * Mọi chữ trên màn hình khách nằm ở đây và ở en.ts, KHÔNG viết cứng trong component.
 * Trong component: const { t } = useTranslation();  t('m01.them')
 * Thêm khoá mới: thêm vào CẢ HAI tệp — TypeScript báo lỗi nếu en.ts thiếu khoá.
 */
export const vi = {
  "chung": {
    "dangTai": "Đang tải...",
    "thuLai": "Thử lại",
    "quayLai": "Quay lại",
    "dong": "đ",
    "huy": "Huỷ",
    "dongY": "Đồng ý",
    "matKetNoi": "Mất kết nối. Kiểm tra mạng rồi thử lại.",
    "loiKhac": "Có lỗi xảy ra. Thử lại.",
    "donCuaBan": "Đơn của bàn",
    "luotConLai": "Còn {{so}} lượt hỏi AI (trong 24 giờ)",
    "hetLuotAi": "Bạn đã dùng hết 20 lượt AI trong 24 giờ. Vui lòng hỏi nhân viên nhé.",
    "guiQuaNhanh": "Bạn gửi quá nhanh. Chờ một chút rồi thử lại.",
    "luuYDiUng": "⚠️ AI không thay thế thông tin dị ứng. Nếu bạn bị dị ứng, hãy hỏi nhân viên.",
    "trangThuNghiem": "Trang thử nghiệm phía khách"
  },
  "theVi": {
    "Cay": "Cay",
    "Ngot": "Ngọt",
    "Chua": "Chua",
    "Man": "Mặn"
  },
  "trangThaiMon": {
    "Cho": "Chờ",
    "DangLam": "Đang làm",
    "Xong": "Xong",
    "Huy": "Đã huỷ"
  },
  "ketNoi": {
    "da-ket-noi": "● Đang cập nhật trực tiếp",
    "dang-ket-noi": "○ Đang kết nối...",
    "mat-ket-noi": "○ Mất kết nối, đang thử lại..."
  },
  "m01": {
    "tatCa": "Tất cả",
    "them": "Thêm",
    "daHet": "Hết món",
    "mucCay": "Cay {{muc}}/3",
    "goiYAI": "Gợi ý cho tôi",
    "gioHang": "Giỏ hàng ({{so}})",
    "goiMon": "Gọi món",
    "loiTaiThucDon": "Không tải được thực đơn.",
    "hoiAIMon": "Hỏi AI về món {{ten}}",
    "banKhongHopLe": "Mã QR không hợp lệ hoặc bàn đang tạm ngừng phục vụ. Vui lòng báo nhân viên.",
    "nhanVien": "Dành cho nhân viên"
  },
  "m02": {
    "tieuDe": "Nhập mã vào bàn",
    "huongDan": "Nhập mã 6 chữ số do nhân viên thu ngân đưa cho bàn của bạn.",
    "xacNhan": "Xác nhận",
    "dangKiemTra": "Đang kiểm tra...",
    "saiMa": "Mã không đúng. Bạn còn {{so}} lần thử.",
    "biKhoa": "Bạn đã nhập sai quá nhiều lần. Thử lại sau {{thoiGian}}.",
    "banChuaMo": "Bàn này chưa được mở. Vui lòng gọi nhân viên.",
    "matKetNoi": "Mất kết nối. Kiểm tra mạng rồi thử lại.",
    "biThuHoi": "Mã của bàn đã được đổi. Vui lòng hỏi nhân viên mã mới."
  },
  "m03": {
    "tieuDe": "Giỏ hàng",
    "trong": "Giỏ hàng đang trống.",
    "xemThucDon": "Xem thực đơn",
    "ghiChu": "Ghi chú cho bếp (ví dụ: không hành)",
    "xoa": "Xoá",
    "tamTinh": "Tạm tính",
    "guiDon": "Gửi đơn",
    "dangGui": "Đang gửi...",
    "giaDoi": "Giá một số món vừa thay đổi. Giá mới đã được cập nhật, vui lòng kiểm tra rồi gửi lại.",
    "monKhongCon": "Một số món vừa hết (đánh dấu đỏ). Vui lòng xoá rồi gửi lại.",
    "phienKhongHopLe": "Phiên của bàn đã thay đổi. Vui lòng nhập lại mã.",
    "phienDaChot": "Bàn đã chốt đơn nên không gọi thêm được. Nhờ thu ngân mở lại nếu cần.",
    "guiQuaNhanh": "Bạn gửi đơn quá nhanh. Chờ một chút rồi thử lại.",
    "loiKhac": "Gửi đơn không thành công. Thử lại.",
    "matKetNoi": "Mất kết nối. Bấm Gửi đơn lại, đơn sẽ không bị gửi trùng."
  },
  "m04": {
    "tieuDe": "Gợi ý món",
    "khauVi": "Bạn thích vị gì? (chọn nhiều)",
    "cheDoAn": "Chế độ ăn",
    "khongYeuCau": "Không yêu cầu",
    "anChay": "Ăn chay",
    "nganSach": "Giá tối đa mỗi món (đ, không bắt buộc)",
    "ghiChu": "Mong muốn khác (ví dụ: món nước, ít dầu)",
    "goiY": "Gợi ý",
    "dangGoiY": "AI đang chọn món...",
    "ketQua": "Món gợi ý cho bạn",
    "khongCoMon": "Không có món nào hợp yêu cầu. Thử bỏ bớt điều kiện nhé.",
    "duPhong": "AI đang bận nên đây là gợi ý theo khẩu vị bạn chọn.",
    "lyDoDuPhong": "Hợp khẩu vị: {{vi}}",
    "themVaoGio": "Thêm vào giỏ",
    "daThem": "Đã thêm ✓",
    "hoiVeMon": "Hỏi AI về món này",
    "canTieuChi": "Chọn ít nhất một tiêu chí (khẩu vị, chế độ ăn, giá hoặc mong muốn) để AI gợi ý.",
    "hetLuotDuPhong": "Bạn đã hết lượt AI. Đây là gợi ý cơ bản theo tiêu chí bạn chọn."
  },
  "m05": {
    "tieuDe": "Hỏi về món",
    "chao": "Xin chào! Bạn muốn biết gì về món {{ten}}?",
    "goiYNhanh": [
      "Món này là gì?",
      "Vị thế nào?",
      "Gồm nguyên liệu gì?",
      "Có cay không?",
      "Ăn thế nào cho ngon?"
    ],
    "oNhap": "Nhập câu hỏi...",
    "gui": "Gửi",
    "dangTraLoi": "AI đang trả lời...",
    "duPhong": "(AI đang bận, đây là thông tin có sẵn của món)",
    "veThucDon": "Về thực đơn",
    "hetLuot": "(đã hết lượt AI, đây là thông tin có sẵn của món)",
    "khongCoMon": "Không tìm thấy món này trong thực đơn."
  },
  "m06": {
    "tieuDe": "Đơn của bàn",
    "daGui": "Đã gửi đơn #{{maDon}} tới bếp.",
    "chuaCoDon": "Bàn chưa gửi đơn nào.",
    "don": "Đơn #{{maDon}} · {{gio}}",
    "lyDoHuy": "Lý do: {{lyDo}}",
    "tamTinh": "Tạm tính (không tính món huỷ)",
    "goiThem": "Gọi thêm món",
    "chotDon": "Chốt đơn",
    "dangChot": "Đang chốt...",
    "xacNhanChot": "Chốt đơn để thanh toán? Sau khi chốt, bàn không gọi thêm món được nữa (trừ khi thu ngân mở lại).",
    "chuaCoMon": "Bàn chưa có món nào để thanh toán.",
    "daChot": "Bàn đã chốt đơn.",
    "xemThanhToan": "Xem thanh toán",
    "monHuyMoi": "Bếp vừa huỷ một món. Xem lý do bên dưới."
  },
  "m07": {
    "tieuDe": "Thanh toán",
    "maHoaDon": "Hoá đơn #{{ma}}",
    "tongTien": "Tổng tiền",
    "chonHinhThuc": "Chọn hình thức thanh toán",
    "tienMat": "Tiền mặt",
    "chuyenKhoan": "Chuyển khoản",
    "huongDanTienMat": "Vui lòng chờ nhân viên đến thu tiền hoặc thanh toán tại quầy.",
    "huongDanQR": "Mở app ngân hàng, quét mã QR. Số tiền và nội dung đã được điền sẵn.",
    "nganHang": "Ngân hàng",
    "soTaiKhoan": "Số tài khoản",
    "chuTaiKhoan": "Chủ tài khoản",
    "noiDung": "Nội dung",
    "daChuyenKhoan": "Tôi đã chuyển khoản",
    "dangGui": "Đang gửi...",
    "choXacNhan": "Đã báo thu ngân. Vui lòng chờ xác nhận...",
    "camOn": "Cảm ơn quý khách!",
    "camOnChiTiet": "Thanh toán hoá đơn #{{ma}} đã hoàn tất. Hẹn gặp lại bạn!",
    "hoaDonHuy": "Thu ngân đã mở lại phiên. Bạn có thể gọi thêm món.",
    "khongCoQR": "Không tạo được mã QR cho ngân hàng này. Bạn vui lòng chuyển khoản theo thông tin bên dưới."
  }
};

export type BanDich = typeof vi;
