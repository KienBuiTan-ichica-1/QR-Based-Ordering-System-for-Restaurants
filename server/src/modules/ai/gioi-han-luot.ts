import { AppError } from '../../utils/errors';
import type { KhoLuotAi } from './luot-ai.repository';

/**
 * GIỚI HẠN LƯỢT AI (F9): mặc định 20 lượt mỗi 24 giờ cho mỗi thiết bị.
 *
 * Hai lớp:
 *   1. Theo thiết bị: lưu CSDL (LUOT_HOI_AI) → khởi động lại server vẫn nhớ.
 *   2. Theo địa chỉ IP: đếm TẠM trong RAM (N10: không lưu IP vào CSDL, không gắn IP với token).
 *      Chặn người cố xoá cookie để lấy token mới. Cả quán dùng chung wifi thì cùng một IP,
 *      nên mức IP phải cao hơn nhiều (mặc định 60).
 *
 * Cả "gợi ý" lẫn "hỏi đáp" đều trừ lượt. Câu hỏi dị ứng trả lời cố định nên KHÔNG trừ lượt.
 */
const MOT_NGAY_MS = 24 * 60 * 60 * 1000;

export function taoGioiHanLuot(p: {
  khoLuot: Pick<KhoLuotAi, 'ghiNeuCon' | 'daDung'>;
  toiDaThietBi: number;
  toiDaIp: number;
  bayGio?: () => number; // truyền vào để test tua thời gian được
}) {
  const bayGio = p.bayGio ?? Date.now;
  const luotIp = new Map<string, number[]>(); // ip → các thời điểm (ms) trong 24 giờ gần nhất

  const luotCuaIp = (ip: string) => {
    const ds = (luotIp.get(ip) ?? []).filter((t) => t > bayGio() - MOT_NGAY_MS);
    if (ds.length) luotIp.set(ip, ds);
    else luotIp.delete(ip); // không giữ IP lâu hơn cần thiết
    return ds;
  };

  const hetLuot = (message: string) => new AppError(429, 'HET_LUOT_AI', message, { so_luot_con_lai: 0 });

  return {
    /** Số lượt còn lại của thiết bị (M04/M05 hiển thị). */
    async conLai(token: string): Promise<number> {
      return Math.max(0, p.toiDaThietBi - (await p.khoLuot.daDung(token)));
    },

    /** Trừ 1 lượt. Hết lượt → AppError 429 HET_LUOT_AI. Trả về số lượt còn lại sau khi trừ. */
    async dungLuot(token: string, ip: string): Promise<number> {
      if (luotCuaIp(ip).length >= p.toiDaIp) throw hetLuot('Mạng này đã dùng hết lượt AI trong 24 giờ.');
      const daDung = await p.khoLuot.ghiNeuCon(token, p.toiDaThietBi);
      if (daDung === null) throw hetLuot('Thiết bị đã dùng hết lượt AI trong 24 giờ.');
      luotIp.set(ip, [...luotCuaIp(ip), bayGio()]);
      return p.toiDaThietBi - daDung;
    },

    /** Dọn bộ đếm IP (index.ts gọi định kỳ). */
    donDep() {
      for (const ip of [...luotIp.keys()]) luotCuaIp(ip);
    },
  };
}

export type GioiHanLuot = ReturnType<typeof taoGioiHanLuot>;
