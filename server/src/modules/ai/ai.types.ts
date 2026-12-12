import type { Mon } from '../menu/menu.types';
import type { NgonNgu } from '../thiet-bi/ngon-ngu';

/** Yêu cầu gợi ý món (M04) sau khi đã kiểm tra bằng zod. */
export interface YeuCauGoiY {
  theVi: string[]; // thẻ vị khách chọn, viết như CSDL: 'Cay' | 'Ngọt' | 'Chua' | 'Mặn'
  cheDoAn?: string | null; // vd 'Ăn chay'
  nganSach?: number | null; // giá tối đa MỖI MÓN (PA2 F1)
  ghiChu: string;
  ngonNgu: NgonNgu;
}

/** Một gợi ý sau khi server đã lọc lại. theViTrung chỉ có ở gợi ý dự phòng. */
export interface GoiY {
  maMon: number;
  lyDo: string;
  theViTrung?: string[];
}

/**
 * "Nhà cung cấp AI": bất cứ thứ gì có 2 hàm này (Claude thật, hoặc AI giả).
 * Nhận AbortSignal để huỷ khi quá 10 giây. Kết quả là `unknown` vì KHÔNG tin AI:
 * goi-y.ts / hoi-dap.ts sẽ kiểm tra lại.
 */
export interface NhaCungCapAI {
  goiYMon(yeuCau: YeuCauGoiY, dsMon: Mon[], signal: AbortSignal): Promise<unknown>;
  hoiDap(cauHoi: string, mon: Mon, ngonNgu: NgonNgu, signal: AbortSignal): Promise<unknown>;
}

/** Lỗi có mã (để ghi log loại lỗi, không ghi nội dung khách nhập — N10). */
export class LoiAI extends Error {
  constructor(
    public readonly ma: string,
    message: string,
  ) {
    super(message);
  }
}
