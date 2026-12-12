import type { Knex } from 'knex';
import { getDb } from '../../db/knex';

/**
 * REPOSITORY bảng LUOT_HOI_AI (PA3 4.2.14): mỗi lượt hỏi AI là MỘT DÒNG (device_token, thoi_gian).
 * Số lượt đã dùng = số dòng của thiết bị trong 24 GIỜ GẦN NHẤT (không phải "hôm nay").
 *
 * Khó ở chỗ: "đếm rồi thêm" là 2 câu SQL. Nếu khách bấm 2 lần cùng lúc khi đã dùng 19 lượt,
 * cả hai cùng đếm thấy 19 < 20 rồi cùng thêm → thành 21 lượt (lỗi "race condition").
 * Cách chống: chạy trong giao dịch và khoá theo thiết bị (pg_advisory_xact_lock). Yêu cầu thứ hai
 * phải chờ yêu cầu thứ nhất COMMIT xong mới được đếm, nên sẽ thấy 20 và bị từ chối.
 * Khoá tự nhả khi giao dịch kết thúc.
 */
const TRONG_24_GIO = "thoi_gian > NOW() - INTERVAL '24 hours'";

async function demLuot(db: Knex | Knex.Transaction, token: string): Promise<number> {
  const dong = await db('luot_hoi_ai')
    .where({ device_token: token })
    .andWhereRaw(TRONG_24_GIO)
    .count<{ n: string }[]>({ n: '*' })
    .first();
  return Number(dong?.n ?? 0);
}

export function taoKhoLuotAi(layDb: () => Knex = getDb) {
  return {
    /** Ghi 1 lượt NẾU chưa tới `toiDa`. Trả về số lượt đã dùng SAU khi ghi, hoặc null nếu đã hết. */
    async ghiNeuCon(token: string, toiDa: number): Promise<number | null> {
      return layDb().transaction(async (tx) => {
        await tx.raw('SELECT pg_advisory_xact_lock(hashtext(?))', [token]);
        const daDung = await demLuot(tx, token);
        if (daDung >= toiDa) return null;
        await tx('luot_hoi_ai').insert({ device_token: token });
        return daDung + 1;
      });
    },

    daDung: (token: string) => demLuot(layDb(), token),

    /** Xoá các dòng cũ hơn 24 giờ (PA3 4.2.14: "xoá định kỳ"). index.ts gọi mỗi giờ. */
    async donDep(): Promise<number> {
      return layDb()('luot_hoi_ai').whereRaw("thoi_gian <= NOW() - INTERVAL '24 hours'").delete();
    },
  };
}

export type KhoLuotAi = ReturnType<typeof taoKhoLuotAi>;
