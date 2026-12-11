/**
 * Các chuỗi class Tailwind dùng lặp lại ở màn hình khách (thiết kế cho điện thoại, rộng tối đa 448px).
 * Nút chính/phụ dùng components/ui/Button của nhóm; ở đây là những thứ Button không có.
 */
export const LOP = {
  /** Link trông như nút chính / nút phụ */
  linkChinh:
    'inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700',
  linkPhu:
    'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50',
  /** Nút dạng chữ */
  lienKet: 'text-sm font-medium text-brand-600 underline-offset-2 hover:underline',
  /** Ô chọn tròn (danh mục, thẻ vị, câu hỏi nhanh) */
  chip: 'shrink-0 cursor-pointer rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 disabled:opacity-50',
  chipChon: 'shrink-0 cursor-pointer rounded-full border border-brand-600 bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700',
  /** Ô nhập */
  oNhap:
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30',
  the: 'rounded-xl border border-slate-200 bg-white p-3 shadow-sm',
  ghiChuNho: 'text-xs text-slate-500',
} as const;
