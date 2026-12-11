import type { BanDich } from './vi';

/** Chuỗi tiếng Anh — cùng cấu trúc với vi.ts. */
export const en: BanDich = {
  "chung": {
    "dangTai": "Loading...",
    "thuLai": "Try again",
    "quayLai": "Back",
    "dong": "₫",
    "huy": "Cancel",
    "dongY": "OK",
    "matKetNoi": "Connection lost. Check your network and try again.",
    "loiKhac": "Something went wrong. Try again.",
    "donCuaBan": "Table orders",
    "luotConLai": "{{so}} AI questions left (per 24 hours)",
    "hetLuotAi": "You have used all 20 AI questions for the last 24 hours. Please ask our staff.",
    "guiQuaNhanh": "You are sending too fast. Please wait a moment.",
    "luuYDiUng": "⚠️ AI does not replace allergy information. If you have allergies, please ask our staff.",
    "trangThuNghiem": "Customer test page"
  },
  "theVi": {
    "Cay": "Spicy",
    "Ngot": "Sweet",
    "Chua": "Sour",
    "Man": "Savory"
  },
  "trangThaiMon": {
    "Cho": "Waiting",
    "DangLam": "Cooking",
    "Xong": "Done",
    "Huy": "Cancelled"
  },
  "ketNoi": {
    "da-ket-noi": "● Live updates on",
    "dang-ket-noi": "○ Connecting...",
    "mat-ket-noi": "○ Connection lost, retrying..."
  },
  "m01": {
    "tatCa": "All",
    "them": "Add",
    "daHet": "Sold out",
    "mucCay": "Spicy {{muc}}/3",
    "goiYAI": "Suggest for me",
    "gioHang": "Cart ({{so}})",
    "goiMon": "Order",
    "loiTaiThucDon": "Could not load the menu.",
    "hoiAIMon": "Ask AI about {{ten}}",
    "banKhongHopLe": "This QR code is not valid or the table is out of service. Please tell our staff.",
    "nhanVien": "Staff login"
  },
  "m02": {
    "tieuDe": "Enter table code",
    "huongDan": "Enter the 6-digit code the cashier gave your table.",
    "xacNhan": "Confirm",
    "dangKiemTra": "Checking...",
    "saiMa": "Wrong code. {{so}} attempts left.",
    "biKhoa": "Too many wrong attempts. Try again in {{thoiGian}}.",
    "banChuaMo": "This table is not open yet. Please call a staff member.",
    "matKetNoi": "Connection lost. Check your network and try again.",
    "biThuHoi": "The table code has changed. Please ask our staff for the new code."
  },
  "m03": {
    "tieuDe": "Cart",
    "trong": "Your cart is empty.",
    "xemThucDon": "View menu",
    "ghiChu": "Note for the kitchen (e.g. no onion)",
    "xoa": "Remove",
    "tamTinh": "Subtotal",
    "guiDon": "Send order",
    "dangGui": "Sending...",
    "giaDoi": "Some prices just changed. New prices are shown, please review and send again.",
    "monKhongCon": "Some dishes just sold out (marked in red). Please remove them and send again.",
    "phienKhongHopLe": "Your table session changed. Please enter the code again.",
    "phienDaChot": "This table has already checked out, so no more orders. Ask the cashier to reopen if needed.",
    "guiQuaNhanh": "You are ordering too fast. Please wait a moment.",
    "loiKhac": "Could not send the order. Try again.",
    "matKetNoi": "Connection lost. Press Send again; the order will not be duplicated."
  },
  "m04": {
    "tieuDe": "Dish suggestions",
    "khauVi": "What flavors do you like? (pick any)",
    "cheDoAn": "Diet",
    "khongYeuCau": "No preference",
    "anChay": "Vegetarian",
    "nganSach": "Max price per dish (₫, optional)",
    "ghiChu": "Anything else (e.g. soup, less oil)",
    "goiY": "Suggest",
    "dangGoiY": "AI is picking dishes...",
    "ketQua": "Suggested for you",
    "khongCoMon": "No dish matches. Try fewer conditions.",
    "duPhong": "The AI is busy, so these are picked by the flavors you chose.",
    "lyDoDuPhong": "Matches your taste: {{vi}}",
    "themVaoGio": "Add to cart",
    "daThem": "Added ✓",
    "hoiVeMon": "Ask AI about this dish",
    "canTieuChi": "Pick at least one option (flavor, diet, price or wish) so the AI can suggest.",
    "hetLuotDuPhong": "You are out of AI questions. Here are basic picks by what you chose."
  },
  "m05": {
    "tieuDe": "Ask about a dish",
    "chao": "Hello! What would you like to know about {{ten}}?",
    "goiYNhanh": [
      "What is this dish?",
      "How does it taste?",
      "What are the ingredients?",
      "Is it spicy?",
      "How should I eat it?"
    ],
    "oNhap": "Type your question...",
    "gui": "Send",
    "dangTraLoi": "AI is answering...",
    "duPhong": "(the AI is busy, this is the stored dish information)",
    "veThucDon": "Back to menu",
    "hetLuot": "(out of AI questions, this is the stored dish information)",
    "khongCoMon": "This dish is not on the menu."
  },
  "m06": {
    "tieuDe": "Table orders",
    "daGui": "Order #{{maDon}} sent to the kitchen.",
    "chuaCoDon": "No orders yet for this table.",
    "don": "Order #{{maDon}} · {{gio}}",
    "lyDoHuy": "Reason: {{lyDo}}",
    "tamTinh": "Subtotal (cancelled dishes excluded)",
    "goiThem": "Order more",
    "chotDon": "Check out",
    "dangChot": "Checking out...",
    "xacNhanChot": "Check out and pay? After this the table cannot order more (unless the cashier reopens it).",
    "chuaCoMon": "There is nothing to pay for yet.",
    "daChot": "This table has checked out.",
    "xemThanhToan": "View payment",
    "monHuyMoi": "The kitchen just cancelled a dish. See the reason below."
  },
  "m07": {
    "tieuDe": "Payment",
    "maHoaDon": "Bill #{{ma}}",
    "tongTien": "Total",
    "chonHinhThuc": "Choose a payment method",
    "tienMat": "Cash",
    "chuyenKhoan": "Bank transfer",
    "huongDanTienMat": "Please wait for our staff or pay at the counter.",
    "huongDanQR": "Open your banking app and scan the QR. The amount and message are filled in.",
    "nganHang": "Bank",
    "soTaiKhoan": "Account number",
    "chuTaiKhoan": "Account holder",
    "noiDung": "Message",
    "daChuyenKhoan": "I have transferred",
    "dangGui": "Sending...",
    "choXacNhan": "The cashier has been notified. Waiting for confirmation...",
    "camOn": "Thank you!",
    "camOnChiTiet": "Bill #{{ma}} is paid. See you again!",
    "hoaDonHuy": "The cashier reopened your table. You can order more.",
    "khongCoQR": "We could not make a QR code for this bank. Please transfer using the details below."
  }
};
