// BẢN ĐỒ ĐƯỜNG DẪN của giao diện khách (theo sơ đồ liên kết màn hình PA3 mục 5.1).
//
// Mã QR trên bàn trỏ tới /ban/<maBan>, ví dụ /ban/3.
//   /ban/3            → M01 Thực đơn
//   /ban/3/nhap-ma    → M02 Nhập mã vào bàn
//   /ban/3/gio-hang   → M03 Giỏ hàng và ghi chú
//   /ban/3/goi-y      → M04 Gợi ý món bằng AI
//   /ban/3/hoi-dap/101 → M05 Hỏi đáp về MỘT món (món 101)
//   /ban/3/don        → M06 Đơn của bàn và chốt đơn
//   /ban/3/thanh-toan/5001 → M07 Thanh toán hoá đơn 5001 (kèm lời cảm ơn khi xong)
//
// Các màn hình nhân viên (M08–M14) là phần của Người A và Người C, chưa có ở đây.
import { Link, Outlet, Route, Routes, useParams } from 'react-router-dom'
import { GioHangProvider } from './gio-hang/GioHangContext.jsx'
import { DANG_DUNG_MOCK } from './api'
import M01ThucDon from './man-hinh/M01ThucDon.jsx'
import M02NhapMa from './man-hinh/M02NhapMa.jsx'
import M03GioHang from './man-hinh/M03GioHang.jsx'
import M04GoiYMon from './man-hinh/M04GoiYMon.jsx'
import M05HoiDap from './man-hinh/M05HoiDap.jsx'
import M06DonCuaBan from './man-hinh/M06DonCuaBan.jsx'
import M07ThanhToan from './man-hinh/M07ThanhToan.jsx'

// Khung chung cho mọi màn hình của một bàn: cấp giỏ hàng riêng cho bàn đó.
// key={maBan}: đổi bàn thì React tạo giỏ mới, không dùng lẫn giỏ của bàn khác.
function KhungBan() {
  const { maBan } = useParams()
  return (
    <GioHangProvider key={maBan} maBan={maBan}>
      <Outlet />
    </GioHangProvider>
  )
}

// Trang gốc chỉ dùng khi phát triển: thay cho việc quét QR thật.
function TrangChuThuNghiem() {
  return (
    <main className="trang trang-giua">
      <h1>Gọi món bằng QR</h1>
      <p>Bình thường khách quét QR trên bàn. Khi phát triển, bấm vào một bàn để giả lập:</p>
      <p><Link className="nut nut-chinh" to="/ban/3">Bàn 03 (đang phục vụ, mã 482915)</Link></p>
      <p><Link className="nut" to="/ban/5">Bàn 05 (chưa mở)</Link></p>
      <p><Link className="nut" to="/ban/9">Bàn 09 (ngừng sử dụng → báo QR không hợp lệ)</Link></p>
      {DANG_DUNG_MOCK && <p className="ghi-chu-nho">Đang dùng dữ liệu giả (mock).</p>}
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<TrangChuThuNghiem />} />
      <Route path="/ban/:maBan" element={<KhungBan />}>
        <Route index element={<M01ThucDon />} />
        <Route path="nhap-ma" element={<M02NhapMa />} />
        <Route path="gio-hang" element={<M03GioHang />} />
        <Route path="goi-y" element={<M04GoiYMon />} />
        <Route path="hoi-dap/:maMon" element={<M05HoiDap />} />
        <Route path="don" element={<M06DonCuaBan />} />
        <Route path="thanh-toan/:maHoaDon" element={<M07ThanhToan />} />
      </Route>
      <Route path="*" element={<main className="trang trang-giua"><h1>404</h1><Link to="/">Về trang đầu</Link></main>} />
    </Routes>
  )
}
