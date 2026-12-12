import { Outlet, useParams } from 'react-router-dom';
import { GioHangProvider } from '../../khach/gio-hang/GioHangProvider';
import '../../khach/i18n'; // nạp cấu hình đa ngôn ngữ trước khi vẽ màn hình khách

/**
 * Khung chung cho mọi màn hình của một bàn (/ban/:maQr/...): cấp giỏ hàng riêng cho bàn đó.
 * key={maQr}: đổi bàn thì React tạo giỏ mới, không dùng lẫn giỏ của bàn khác.
 *
 * BẢN ĐỒ ĐƯỜNG DẪN (PA3 mục 5.1). maQr là chuỗi trên mã QR của bàn:
 *   /ban/:maQr                     → M01 Thực đơn
 *   /ban/:maQr/nhap-ma             → M02 Nhập mã vào bàn
 *   /ban/:maQr/gio-hang            → M03 Giỏ hàng và ghi chú
 *   /ban/:maQr/goi-y               → M04 Gợi ý món bằng AI
 *   /ban/:maQr/hoi-dap/:maMon      → M05 Hỏi đáp về MỘT món
 *   /ban/:maQr/don                 → M06 Đơn của bàn và chốt đơn
 *   /ban/:maQr/thanh-toan/:maHoaDon → M07 Thanh toán (kèm lời cảm ơn khi xong)
 */
export function KhachLayout() {
  const { maQr = '' } = useParams();
  return (
    <GioHangProvider key={maQr} ban={maQr}>
      <Outlet />
    </GioHangProvider>
  );
}
