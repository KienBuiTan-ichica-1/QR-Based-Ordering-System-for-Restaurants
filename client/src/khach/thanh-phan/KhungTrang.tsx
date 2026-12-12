import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { TrangThaiKetNoi } from '../realtime';

/**
 * Khung chung của mọi màn hình khách: thanh tiêu đề (nút quay lại, tiêu đề, nút đổi VI/EN)
 * và vùng nội dung. `coThanhDuoi` chừa chỗ cho thanh cố định ở đáy màn hình.
 */
export function KhungTrang({
  tieuDe,
  quayLaiVe,
  coThanhDuoi = false,
  children,
}: {
  tieuDe: string;
  quayLaiVe?: string;
  coThanhDuoi?: boolean;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const ngonNguKhac = i18n.language === 'en' ? 'vi' : 'en';

  async function doiNgonNgu() {
    await i18n.changeLanguage(ngonNguKhac); // đổi chữ giao diện ngay
    // Báo server để lần sau trả thực đơn đúng ngôn ngữ (B8). Lỗi ở đây không quan trọng.
    api.doiNgonNgu(ngonNguKhac).catch(() => {});
  }

  return (
    <div className={`mx-auto min-h-screen max-w-md bg-slate-50 ${coThanhDuoi ? 'pb-28' : 'pb-6'}`}>
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-3">
        {quayLaiVe ? (
          <Link
            to={quayLaiVe}
            aria-label={t('chung.quayLai')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-lg text-slate-700 hover:bg-slate-100"
          >
            ←
          </Link>
        ) : (
          <span className="h-9 w-9" />
        )}
        <h1 className="flex-1 truncate text-center text-base font-semibold text-slate-900">{tieuDe}</h1>
        <button
          onClick={doiNgonNgu}
          className="h-9 rounded-full border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {ngonNguKhac.toUpperCase()}
        </button>
      </header>
      {children}
    </div>
  );
}

/** Thanh cố định ở đáy màn hình (giỏ hàng, gửi đơn, ô hỏi AI). */
export function ThanhDuoi({ children }: { children: ReactNode }) {
  return (
    <div className="fixed bottom-0 left-1/2 z-20 w-full max-w-md -translate-x-1/2 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      {children}
    </div>
  );
}

const TONE = {
  loi: 'border-red-200 bg-red-50 text-red-700',
  thongTin: 'border-amber-200 bg-amber-50 text-amber-800',
  thanhCong: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

/** Hộp thông báo. */
export function ThongBao({ loai = 'thongTin', children }: { loai?: keyof typeof TONE; children: ReactNode }) {
  return (
    <div role={loai === 'loi' ? 'alert' : 'status'} className={`mx-3 my-2 rounded-lg border px-3 py-2 text-sm ${TONE[loai]}`}>
      {children}
    </div>
  );
}

/** Ảnh món; chưa có ảnh thì hiện ô màu với chữ cái đầu. */
export function AnhMon({ ten, hinhAnh, nho = false }: { ten: string; hinhAnh?: string | null; nho?: boolean }) {
  const kichThuoc = nho ? 'h-12 w-12 text-lg' : 'h-20 w-20 text-2xl';
  return hinhAnh ? (
    <img src={hinhAnh} alt="" className={`${kichThuoc} shrink-0 rounded-lg object-cover`} />
  ) : (
    <div
      aria-hidden="true"
      className={`${kichThuoc} flex shrink-0 items-center justify-center rounded-lg bg-brand-100 font-bold text-brand-700`}
    >
      {ten.charAt(0)}
    </div>
  );
}

const MAU_THE_VI: Record<string, string> = {
  Cay: 'bg-red-50 text-red-700',
  Ngot: 'bg-pink-50 text-pink-700',
  Chua: 'bg-lime-50 text-lime-700',
  Man: 'bg-sky-50 text-sky-700',
};

/** Nhãn thẻ vị (Cay, Ngọt...). Thẻ mới quản lý thêm mà chưa có bản dịch thì hiện nguyên chữ. */
export function NhanTheVi({ ma, children }: { ma: string; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${MAU_THE_VI[ma] ?? 'bg-slate-100 text-slate-600'}`}>
      {children ?? t(`theVi.${ma}`, { defaultValue: ma })}
    </span>
  );
}

/** Dòng nhỏ báo trạng thái kết nối realtime. */
export function ChiBaoKetNoi({ ketNoi }: { ketNoi: TrangThaiKetNoi }) {
  const { t } = useTranslation();
  const mau = ketNoi === 'da-ket-noi' ? 'text-emerald-600' : ketNoi === 'mat-ket-noi' ? 'text-red-600' : 'text-slate-500';
  return <p className={`px-3 pt-2 text-xs ${mau}`}>{t(`ketNoi.${ketNoi}`)}</p>;
}
