import type { Mon } from '../menu/menu.types';
import { chuan } from '../menu/menu.types';
import { LoiAI, type NhaCungCapAI } from './ai.types';

/**
 * B-10: AI GIẢ — thay AI thật khi phát triển/kiểm thử, không tốn tiền, không cần mạng.
 * Chọn chế độ bằng AI_GIA_CHE_DO trong .env để thử đủ tình huống xấu:
 *   binh-thuong : gợi ý hợp lý NHƯNG cố tình lẫn 1 món bịa (9999) và cả món đã Hết
 *                 → để thấy server lọc bỏ đúng.
 *   du-lieu-bay : trả dữ liệu sai định dạng → server phải chuyển sang gợi ý dự phòng.
 *   loi         : ném lỗi như khi mất mạng / hết tiền API → dự phòng.
 *   cham        : chờ 15 giây (quá hạn 10 giây) → server huỷ và dùng dự phòng.
 */
export type CheDoAiGia = 'binh-thuong' | 'du-lieu-bay' | 'loi' | 'cham';

const cho = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const hen = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(hen);
      reject(new LoiAI('HUY', 'Đã huỷ'));
    });
  });

export function taoNhaCungCapGia(
  p: { cheDo?: CheDoAiGia; thoiGianCham?: number; doTre?: number } = {},
): NhaCungCapAI {
  const cheDo = p.cheDo ?? 'binh-thuong';
  async function truocKhiTra(signal: AbortSignal) {
    if (cheDo === 'loi') throw new LoiAI('AI_GIA_LOI', 'AI giả: lỗi kết nối');
    await cho(cheDo === 'cham' ? (p.thoiGianCham ?? 15_000) : (p.doTre ?? 300), signal);
  }

  return {
    async goiYMon(yc, dsMon: Mon[], signal) {
      await truocKhiTra(signal);
      if (cheDo === 'du-lieu-bay') return { day: 'không phải mảng' };
      const en = yc.ngonNgu === 'en';
      const muon = new Set(yc.theVi.map(chuan));
      const hop = dsMon.filter((m) => muon.size === 0 || m.theVi.some((v) => muon.has(chuan(v))));
      return [
        { maMon: 9999, lyDo: 'Món bịa — server phải loại' },
        ...hop.map((m) => ({
          maMon: m.maMon,
          lyDo: `${en ? '(fake AI) Matches your taste' : '(AI giả) Hợp khẩu vị'}: ${m.theVi.join(', ')}`,
        })),
      ];
    },

    async hoiDap(_cauHoi, mon, ngonNgu, signal) {
      await truocKhiTra(signal);
      if (cheDo === 'du-lieu-bay') return 12345; // không phải chuỗi
      const ten = ngonNgu === 'en' && mon.tenAnh ? mon.tenAnh : mon.tenViet;
      return ngonNgu === 'en'
        ? `(fake AI) You asked about "${ten}". Spice level ${mon.mucCay}/3. Please ask our staff for more details.`
        : `(AI giả) Bạn hỏi về món "${ten}". Mức cay ${mon.mucCay}/3. Bạn hỏi nhân viên để biết thêm chi tiết nhé.`;
    },
  };
}
