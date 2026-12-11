import { chuCuaMon } from '../menu/menu.service';
import type { Mon } from '../menu/menu.types';
import type { NgonNgu } from '../thiet-bi/ngon-ngu';
import { chayCoHanGio } from './goi-y';

/**
 * HỎI ĐÁP VỀ MỘT MÓN (B-08, màn M05; PA2 U007, F5–F7).
 *   - Khách hỏi về MỘT món cụ thể (ma_mon). AI chỉ nhận dữ liệu của đúng món đó (F5).
 *   - Câu hỏi tối đa 300 ký tự (kiểm tra ở route).
 *   - Câu hỏi về DỊ ỨNG → trả lời CỐ ĐỊNH, KHÔNG hỏi AI, KHÔNG trừ lượt (F6, U007 4c).
 *     AI có thể nói sai ("món này không có đậu phộng") và khách dị ứng có thể gặp nguy hiểm.
 *   - AI lỗi / chậm / trả bậy → hiển thị mô tả và nguyên liệu có sẵn của món (U007 3a).
 *   - Câu trả lời của AI bị cắt tối đa 500 ký tự. Không ghi câu hỏi vào log (N10).
 */
export const CAU_HOI_TOI_DA = 300;
export const TRA_LOI_TOI_DA = 500;

export const TRA_LOI_DI_UNG: Record<NgonNgu, string> = {
  vi: 'Với các câu hỏi về dị ứng, bạn vui lòng hỏi trực tiếp nhân viên để được xác nhận chính xác thành phần món ăn. Trợ lý AI không trả lời về dị ứng để đảm bảo an toàn cho bạn.',
  en: 'For allergy questions, please ask our staff directly so they can confirm the exact ingredients. The AI assistant does not answer allergy questions, for your safety.',
};

// Từ khoá dị ứng (viết thường, có dấu và không dấu). Thà nhận nhầm còn hơn bỏ sót.
const TU_DI_UNG = [
  'dị ứng', 'di ung', 'allerg', 'đậu phộng', 'dau phong', 'lạc', 'peanut', 'gluten', 'lactose',
  'hải sản có', 'shellfish', 'tree nut', 'không dung nạp', 'intoleran',
];

export const laCauHoiDiUng = (cauHoi: string) => {
  const s = cauHoi.normalize('NFC').toLowerCase();
  return TU_DI_UNG.some((tu) => s.includes(tu));
};

/** Thông tin CÓ SẴN của món (do quản lý nhập), dùng khi không hỏi được AI. */
export function thongTinCoSan(mon: Mon, ngonNgu: NgonNgu): string {
  const { ten, moTa, nguyenLieu } = chuCuaMon(mon, ngonNgu);
  const nhan =
    ngonNgu === 'en'
      ? { nl: 'Ingredients', chuaCo: 'No description yet. Please ask our staff.' }
      : { nl: 'Nguyên liệu', chuaCo: 'Chưa có mô tả. Bạn vui lòng hỏi nhân viên nhé.' };
  const phan = [moTa && `${moTa.replace(/\.$/, '')}.`, nguyenLieu && `${nhan.nl}: ${nguyenLieu}.`].filter(Boolean);
  return `${ten}: ${phan.length ? phan.join(' ') : nhan.chuaCo}`;
}

export type LoaiTraLoi = 'ai' | 'di-ung' | 'du-phong';

export async function traLoiCauHoi(
  cauHoi: string,
  mon: Mon,
  ngonNgu: NgonNgu,
  p: {
    hoiAI: (cauHoi: string, mon: Mon, ngonNgu: NgonNgu, signal: AbortSignal) => Promise<unknown>;
    thoiGianChoMs: number;
    ghiLog?: (loi: unknown) => void;
  },
): Promise<{ traLoi: string; loai: LoaiTraLoi }> {
  if (laCauHoiDiUng(cauHoi)) return { traLoi: TRA_LOI_DI_UNG[ngonNgu], loai: 'di-ung' };
  try {
    const traLoi = await chayCoHanGio((signal) => p.hoiAI(cauHoi, mon, ngonNgu, signal), p.thoiGianChoMs);
    if (typeof traLoi === 'string' && traLoi.trim()) {
      return { traLoi: traLoi.trim().slice(0, TRA_LOI_TOI_DA), loai: 'ai' };
    }
  } catch (loi) {
    p.ghiLog?.(loi); // chỉ loại lỗi, không có câu hỏi
  }
  return { traLoi: thongTinCoSan(mon, ngonNgu), loai: 'du-phong' };
}
