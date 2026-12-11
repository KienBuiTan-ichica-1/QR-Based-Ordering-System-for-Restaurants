import { Link } from 'react-router-dom';
import { DANG_DUNG_MOCK } from '../../khach/api';
import { LOP } from '../../khach/thanh-phan/lop';

/**
 * Trang /thu-khach — chỉ để phát triển: thay cho việc quét QR thật.
 * Ở chế độ mock có sẵn Bàn 03 (đang phục vụ, mã 482915), Bàn 05 (chưa mở), Bàn 09 (ngừng sử dụng).
 * Chạy server thật thì lấy đường dẫn QR của bàn ở trang quản lý bàn (M12).
 */
export function KhachThuNghiemPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-3 p-6">
      <h1 className="text-xl font-bold text-slate-900">Gọi món bằng QR — trang thử nghiệm</h1>
      <p className="text-sm text-slate-600">
        Bình thường khách quét QR trên bàn. Khi phát triển, bấm vào một bàn để giả lập:
      </p>
      <Link className={LOP.linkChinh} to="/ban/3">
        Bàn 03 (đang phục vụ, mã 482915)
      </Link>
      <Link className={LOP.linkPhu} to="/ban/5">
        Bàn 05 (chưa mở)
      </Link>
      <Link className={LOP.linkPhu} to="/ban/9">
        Bàn 09 (ngừng sử dụng → báo QR không hợp lệ)
      </Link>
      <p className={LOP.ghiChuNho}>
        {DANG_DUNG_MOCK
          ? 'Đang dùng dữ liệu giả (mock). Mở Console và gõ __mock để xem lệnh thử nghiệm.'
          : 'Đang gọi server thật (VITE_DUNG_MOCK=false).'}
      </p>
    </main>
  );
}
