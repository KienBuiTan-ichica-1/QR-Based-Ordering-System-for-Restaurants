import { getDb } from '../../db/knex';

export interface CategoryRecord {
  ma_danh_muc: number;
  ten_viet: string;
  ten_anh: string | null;
  so_luong_mon?: number;
}

export const danhMucRepository = {
  async listAll(): Promise<CategoryRecord[]> {
    const rows = await getDb()('danh_muc as dm')
      .leftJoin('mon as m', 'm.ma_danh_muc', 'dm.ma_danh_muc')
      .select('dm.ma_danh_muc', 'dm.ten_viet', 'dm.ten_anh')
      .count('m.ma_mon as so_luong_mon')
      .groupBy('dm.ma_danh_muc', 'dm.ten_viet', 'dm.ten_anh')
      .orderBy('dm.ma_danh_muc', 'asc');

    return rows.map((row) => ({
      ma_danh_muc: Number(row.ma_danh_muc),
      ten_viet: String(row.ten_viet),
      ten_anh: row.ten_anh ? String(row.ten_anh) : null,
      so_luong_mon: Number(row.so_luong_mon ?? 0),
    }));
  },

  async findById(id: number): Promise<CategoryRecord | undefined> {
    return getDb()<CategoryRecord>('danh_muc').where('ma_danh_muc', id).first();
  },

  async countDishes(id: number): Promise<number> {
    const res = await getDb()('mon')
      .where('ma_danh_muc', id)
      .count<{ count: string }[]>('* as count')
      .first();
    return Number(res?.count ?? 0);
  },

  async create(data: { ten_viet: string; ten_anh: string | null }): Promise<CategoryRecord> {
    const [created] = await getDb()<CategoryRecord>('danh_muc').insert(data).returning('*');
    return created;
  },

  async update(
    id: number,
    data: { ten_viet: string; ten_anh: string | null },
  ): Promise<CategoryRecord | undefined> {
    const [updated] = await getDb()<CategoryRecord>('danh_muc')
      .where('ma_danh_muc', id)
      .update(data)
      .returning('*');
    return updated;
  },

  async remove(id: number): Promise<number> {
    return getDb()('danh_muc').where('ma_danh_muc', id).del();
  },
};
