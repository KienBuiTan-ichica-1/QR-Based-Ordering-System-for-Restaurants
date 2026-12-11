import { chuan, conBan, type Mon } from '../menu/menu.types';
import { LoiAI, type GoiY, type YeuCauGoiY } from './ai.types';

/**
 * GỢI Ý MÓN BẰNG AI — phần lõi (B-08; luật F1–F9, N2).
 *
 * Nguyên tắc quan trọng nhất: KHÔNG TIN AI.
 * AI có thể bịa ra món không có thật, gợi ý món đã hết, trả JSON sai định dạng, hoặc trả quá chậm.
 * Vì vậy server luôn:
 *   1. Gọi AI với giới hạn thời gian (AI_TIMEOUT_MS, mặc định 10 giây — F8).
 *   2. Lọc lại từng món AI trả về bằng dữ liệu thật trong CSDL (locGoiY).
 *   3. AI lỗi / chậm / lọc xong không còn món nào → gợi ý dự phòng theo thẻ vị (goiYDuPhong).
 *
 * Tệp này KHÔNG gọi nhà cung cấp AI cụ thể nào: hàm goiAI được truyền từ ngoài vào
 * (dependency injection), nên đổi nhà cung cấp hay test bằng AI giả đều không phải sửa tệp này.
 */
export const SO_MON_GOI_Y_TOI_DA = 5;
const DO_DAI_LY_DO_TOI_DA = 200;

/** Đúng chế độ ăn khách yêu cầu (không yêu cầu thì món nào cũng được). */
const dungCheDoAn = (mon: Mon, cheDoAn?: string | null) =>
  !cheDoAn || (mon.cheDoAn != null && chuan(mon.cheDoAn) === chuan(cheDoAn));

/** Giá món không vượt ngân sách tối đa mỗi món (không nhập thì món nào cũng được). */
const trongNganSach = (mon: Mon, nganSach?: number | null) => !nganSach || mon.gia <= nganSach;

/** Các thẻ vị của món trùng với khẩu vị khách chọn. */
const theViTrung = (mon: Mon, khauVi: string[]) => {
  const muon = new Set(khauVi.map(chuan));
  return mon.theVi.filter((v) => muon.has(chuan(v)));
};

/** Khách đã chọn ít nhất một tiêu chí chưa (PA2 U006 kịch bản phụ 2a)? */
export const coTieuChi = (yc: Pick<YeuCauGoiY, 'theVi' | 'cheDoAn' | 'nganSach' | 'ghiChu'>) =>
  Boolean(yc.theVi.length || yc.cheDoAn || yc.nganSach || yc.ghiChu.trim());

/**
 * Lọc lại kết quả AI bằng dữ liệu thật.
 * @param ketQuaAI mong đợi dạng [{ maMon, lyDo }] nhưng có thể là bất cứ thứ gì
 */
export function locGoiY(ketQuaAI: unknown, dsMon: Mon[], yc: Partial<YeuCauGoiY> = {}): GoiY[] {
  if (!Array.isArray(ketQuaAI)) return []; // sai định dạng → coi như không gợi ý gì

  const monTheoMa = new Map(dsMon.map((m) => [m.maMon, m]));
  const daChon = new Set<number>();
  const ketQua: GoiY[] = [];

  for (const goiY of ketQuaAI as Array<{ maMon?: unknown; lyDo?: unknown } | null>) {
    if (ketQua.length >= SO_MON_GOI_Y_TOI_DA) break;
    const maMon = Number(goiY?.maMon);
    const mon = monTheoMa.get(maMon);

    if (!mon) continue; // món AI bịa ra
    if (daChon.has(maMon)) continue; // gợi ý trùng
    if (!conBan(mon)) continue; // món Hết hoặc đang Ẩn
    if (!dungCheDoAn(mon, yc.cheDoAn)) continue;
    if (!trongNganSach(mon, yc.nganSach)) continue; // đắt hơn ngân sách mỗi món

    daChon.add(maMon);
    ketQua.push({
      maMon,
      // Lý do do AI viết: chỉ nhận chuỗi, cắt bớt nếu quá dài.
      lyDo: typeof goiY?.lyDo === 'string' ? goiY.lyDo.trim().slice(0, DO_DAI_LY_DO_TOI_DA) : '',
    });
  }
  return ketQua;
}

/** Gợi ý dự phòng KHÔNG dùng AI (F8, U006 1a): xếp món theo số thẻ vị trùng với khẩu vị khách. */
export function goiYDuPhong(dsMon: Mon[], yc: Partial<YeuCauGoiY> = {}): GoiY[] {
  const khauVi = yc.theVi ?? [];
  return dsMon
    .filter((m) => conBan(m) && dungCheDoAn(m, yc.cheDoAn) && trongNganSach(m, yc.nganSach))
    .map((mon) => ({ mon, trung: theViTrung(mon, khauVi) }))
    .filter((x) => khauVi.length === 0 || x.trung.length > 0)
    .sort((a, b) => b.trung.length - a.trung.length || a.mon.gia - b.mon.gia) // trùng nhiều trước, rẻ trước
    .slice(0, SO_MON_GOI_Y_TOI_DA)
    // lyDo để trống: giao diện tự ghép câu theo ngôn ngữ từ theViTrung.
    .map(({ mon, trung }) => ({ maMon: mon.maMon, lyDo: '', theViTrung: trung }));
}

/**
 * Chạy một việc bất đồng bộ nhưng chỉ chờ tối đa `ms` mili-giây.
 * Hết giờ thì báo LoiAI('HET_GIO') và ra hiệu huỷ request (AbortSignal) để không tốn tài nguyên.
 */
export async function chayCoHanGio<T>(viec: (signal: AbortSignal) => Promise<T>, ms: number): Promise<T> {
  const boHuy = new AbortController();
  let henGio: NodeJS.Timeout | undefined;
  const hetGio = new Promise<never>((_, reject) => {
    henGio = setTimeout(() => {
      boHuy.abort();
      reject(new LoiAI('HET_GIO', 'AI phản hồi quá lâu'));
    }, ms);
  });
  try {
    return await Promise.race([viec(boHuy.signal), hetGio]);
  } finally {
    clearTimeout(henGio); // xong sớm thì tắt hẹn giờ
  }
}

/** Hàm chính mà route POST /api/ai/goi-y gọi. */
export async function goiYMon(
  yc: YeuCauGoiY,
  p: {
    dsMon: Mon[];
    goiAI: (yc: YeuCauGoiY, dsMon: Mon[], signal: AbortSignal) => Promise<unknown>;
    thoiGianChoMs: number;
    ghiLog?: (loi: unknown) => void;
  },
): Promise<{ goiY: GoiY[]; duPhong: boolean }> {
  try {
    const ketQuaAI = await chayCoHanGio((signal) => p.goiAI(yc, p.dsMon, signal), p.thoiGianChoMs);
    const goiY = locGoiY(ketQuaAI, p.dsMon, yc);
    if (goiY.length > 0) return { goiY, duPhong: false };
    // AI trả toàn món không hợp lệ → vẫn có gợi ý cho khách bằng dự phòng.
  } catch (loi) {
    p.ghiLog?.(loi); // chỉ ghi loại lỗi, không ghi yc.ghiChu của khách
  }
  return { goiY: goiYDuPhong(p.dsMon, yc), duPhong: true };
}
