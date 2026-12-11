import { Link, useParams } from 'react-router-dom';

/**
 * Placeholder M01–M07 — Giao diện phía khách (Người B phụ trách: B-03 → B-09).
 */
export function CustomerPlaceholderPage() {
  const { maQr } = useParams();

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center p-6 text-center">
      <div className="w-full rounded-2xl border border-dashed border-slate-300 bg-white p-6 shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">
          QR
        </div>
        <h1 className="text-lg font-bold text-slate-900">Giao diện khách hàng (M01–M07)</h1>
        {maQr && (
          <p className="mt-2 text-xs text-slate-500">
            Mã QR bàn đã quét: <span className="font-mono font-semibold text-slate-800">{maQr}</span>
          </p>
        )}
        <p className="mt-3 text-sm text-slate-500">
          Khu vực dành cho Người B triển khai thực đơn song ngữ VI/EN, nhập mã bàn, giỏ hàng, AI gợi
          ý/hỏi đáp và thanh toán VietQR.
        </p>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <Link to="/dang-nhap" className="text-sm font-medium text-brand-600 hover:underline">
            Đăng nhập dành cho nhân viên →
          </Link>
        </div>
      </div>
    </div>
  );
}
