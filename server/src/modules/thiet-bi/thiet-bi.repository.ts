import type { Knex } from 'knex';
import { getDb } from '../../db/knex';
import type { NgonNgu } from './ngon-ngu';

/**
 * REPOSITORY bảng THIET_BI (PA3 4.2.12) — tầng duy nhất viết SQL cho bảng này.
 * Nhận hàm lấy kết nối CSDL (mặc định getDb) để test có thể truyền CSDL khác.
 * Dùng query builder của knex nên dữ liệu khách luôn đi qua tham số (chống SQL injection).
 */
export function taoKhoThietBi(layDb: () => Knex = getDb) {
  return {
    /** null nếu token chưa có trong CSDL (token giả / đã bị xoá). */
    async lay(token: string): Promise<{ ngonNgu: NgonNgu } | null> {
      const dong = await layDb()('thiet_bi').select('ngon_ngu').where({ device_token: token }).first();
      return dong ? { ngonNgu: dong.ngon_ngu as NgonNgu } : null;
    },
    async tao(token: string): Promise<void> {
      await layDb()('thiet_bi').insert({ device_token: token }).onConflict('device_token').ignore();
    },
    async datNgonNgu(token: string, ngonNgu: NgonNgu): Promise<void> {
      await layDb()('thiet_bi').where({ device_token: token }).update({ ngon_ngu: ngonNgu });
    },
  };
}

export type KhoThietBi = ReturnType<typeof taoKhoThietBi>;
