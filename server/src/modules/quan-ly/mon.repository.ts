import { getDb } from '../../db/knex';

export type DishAvailability = 'Còn' | 'Hết';
export type DishVisibility = 'Hiện' | 'Ẩn';

export interface TasteTagRecord {
  ma_the_vi: number;
  ma_code: string;
  nhan_viet: string;
  nhan_anh: string;
}

export interface DishPayload {
  ten_viet: string;
  ten_anh: string | null;
  mo_ta_viet: string | null;
  mo_ta_anh: string | null;
  nguyen_lieu_viet: string | null;
  nguyen_lieu_anh: string | null;
  hinh_anh: string | null;
  gia: number;
  ma_danh_muc: number;
  muc_cay: number;
  che_do_an: string | null;
  tinh_trang: DishAvailability;
  hien_thi: DishVisibility;
}

export interface DishRecord extends DishPayload {
  ma_mon: number;
  ten_danh_muc_viet?: string;
  the_vi: TasteTagRecord[];
  da_co_trong_don: boolean;
}

export interface DishFilter {
  q?: string;
  ma_danh_muc?: number;
  hien_thi?: DishVisibility;
  tinh_trang?: DishAvailability;
}

export const monRepository = {
  async listTasteTags(): Promise<TasteTagRecord[]> {
    return getDb()<TasteTagRecord>('the_vi').orderBy('ma_the_vi', 'asc');
  },

  async findValidTasteTagIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) return [];
    const rows = await getDb()('the_vi').whereIn('ma_the_vi', ids).select('ma_the_vi');
    return rows.map((r) => Number(r.ma_the_vi));
  },

  async listDishes(filter: DishFilter): Promise<DishRecord[]> {
    const db = getDb();
    const query = db('mon as m')
      .join('danh_muc as dm', 'dm.ma_danh_muc', 'm.ma_danh_muc')
      .select('m.*', 'dm.ten_viet as ten_danh_muc_viet')
      .orderBy('m.ma_mon', 'desc');

    if (filter.q) {
      const likePattern = `%${filter.q}%`;
      query.where((qb) => {
        qb.whereILike('m.ten_viet', likePattern).orWhereILike('m.ten_anh', likePattern);
      });
    }
    if (filter.ma_danh_muc) {
      query.where('m.ma_danh_muc', filter.ma_danh_muc);
    }
    if (filter.hien_thi) {
      query.where('m.hien_thi', filter.hien_thi);
    }
    if (filter.tinh_trang) {
      query.where('m.tinh_trang', filter.tinh_trang);
    }

    const dishes = await query;
    if (dishes.length === 0) return [];

    const dishIds = dishes.map((d) => Number(d.ma_mon));

    const [tagLinks, orderedRows] = await Promise.all([
      db('mon_the_vi as mtv')
        .join('the_vi as tv', 'tv.ma_the_vi', 'mtv.ma_the_vi')
        .whereIn('mtv.ma_mon', dishIds)
        .select('mtv.ma_mon', 'tv.ma_the_vi', 'tv.ma_code', 'tv.nhan_viet', 'tv.nhan_anh')
        .orderBy('tv.ma_the_vi', 'asc'),
      db('mon_trong_don').whereIn('ma_mon', dishIds).distinct('ma_mon'),
    ]);

    const tagsByDish = new Map<number, TasteTagRecord[]>();
    for (const row of tagLinks) {
      const maMon = Number(row.ma_mon);
      const list = tagsByDish.get(maMon) ?? [];
      list.push({
        ma_the_vi: Number(row.ma_the_vi),
        ma_code: String(row.ma_code),
        nhan_viet: String(row.nhan_viet),
        nhan_anh: String(row.nhan_anh),
      });
      tagsByDish.set(maMon, list);
    }

    const orderedSet = new Set(orderedRows.map((r) => Number(r.ma_mon)));

    return dishes.map((d) => ({
      ma_mon: Number(d.ma_mon),
      ten_viet: String(d.ten_viet),
      ten_anh: d.ten_anh ? String(d.ten_anh) : null,
      mo_ta_viet: d.mo_ta_viet ? String(d.mo_ta_viet) : null,
      mo_ta_anh: d.mo_ta_anh ? String(d.mo_ta_anh) : null,
      nguyen_lieu_viet: d.nguyen_lieu_viet ? String(d.nguyen_lieu_viet) : null,
      nguyen_lieu_anh: d.nguyen_lieu_anh ? String(d.nguyen_lieu_anh) : null,
      hinh_anh: d.hinh_anh ? String(d.hinh_anh) : null,
      gia: Number(d.gia),
      ma_danh_muc: Number(d.ma_danh_muc),
      ten_danh_muc_viet: String(d.ten_danh_muc_viet),
      muc_cay: Number(d.muc_cay),
      che_do_an: d.che_do_an ? String(d.che_do_an) : null,
      tinh_trang: d.tinh_trang as DishAvailability,
      hien_thi: d.hien_thi as DishVisibility,
      the_vi: tagsByDish.get(Number(d.ma_mon)) ?? [],
      da_co_trong_don: orderedSet.has(Number(d.ma_mon)),
    }));
  },

  async findById(id: number): Promise<DishRecord | undefined> {
    const db = getDb();
    const d = await db('mon as m')
      .join('danh_muc as dm', 'dm.ma_danh_muc', 'm.ma_danh_muc')
      .select('m.*', 'dm.ten_viet as ten_danh_muc_viet')
      .where('m.ma_mon', id)
      .first();

    if (!d) return undefined;

    const [tags, ordered] = await Promise.all([
      db('mon_the_vi as mtv')
        .join('the_vi as tv', 'tv.ma_the_vi', 'mtv.ma_the_vi')
        .where('mtv.ma_mon', id)
        .select('tv.ma_the_vi', 'tv.ma_code', 'tv.nhan_viet', 'tv.nhan_anh')
        .orderBy('tv.ma_the_vi', 'asc'),
      db('mon_trong_don').where('ma_mon', id).first('ma_mtd'),
    ]);

    return {
      ma_mon: Number(d.ma_mon),
      ten_viet: String(d.ten_viet),
      ten_anh: d.ten_anh ? String(d.ten_anh) : null,
      mo_ta_viet: d.mo_ta_viet ? String(d.mo_ta_viet) : null,
      mo_ta_anh: d.mo_ta_anh ? String(d.mo_ta_anh) : null,
      nguyen_lieu_viet: d.nguyen_lieu_viet ? String(d.nguyen_lieu_viet) : null,
      nguyen_lieu_anh: d.nguyen_lieu_anh ? String(d.nguyen_lieu_anh) : null,
      hinh_anh: d.hinh_anh ? String(d.hinh_anh) : null,
      gia: Number(d.gia),
      ma_danh_muc: Number(d.ma_danh_muc),
      ten_danh_muc_viet: String(d.ten_danh_muc_viet),
      muc_cay: Number(d.muc_cay),
      che_do_an: d.che_do_an ? String(d.che_do_an) : null,
      tinh_trang: d.tinh_trang as DishAvailability,
      hien_thi: d.hien_thi as DishVisibility,
      the_vi: tags.map((t) => ({
        ma_the_vi: Number(t.ma_the_vi),
        ma_code: String(t.ma_code),
        nhan_viet: String(t.nhan_viet),
        nhan_anh: String(t.nhan_anh),
      })),
      da_co_trong_don: Boolean(ordered),
    };
  },

  async create(payload: DishPayload, theViIds: number[]): Promise<DishRecord> {
    const db = getDb();
    const maMon = await db.transaction(async (trx) => {
      const [inserted] = await trx('mon').insert(payload).returning('ma_mon');
      const id = Number(inserted.ma_mon);
      if (theViIds.length > 0) {
        await trx('mon_the_vi').insert(
          theViIds.map((ma_the_vi) => ({ ma_mon: id, ma_the_vi })),
        );
      }
      return id;
    });
    return (await this.findById(maMon))!;
  },

  async update(id: number, payload: DishPayload, theViIds: number[]): Promise<DishRecord> {
    const db = getDb();
    await db.transaction(async (trx) => {
      await trx('mon').where('ma_mon', id).update(payload);
      await trx('mon_the_vi').where('ma_mon', id).del();
      if (theViIds.length > 0) {
        await trx('mon_the_vi').insert(
          theViIds.map((ma_the_vi) => ({ ma_mon: id, ma_the_vi })),
        );
      }
    });
    return (await this.findById(id))!;
  },

  async updateVisibility(id: number, hien_thi: DishVisibility): Promise<DishRecord> {
    await getDb()('mon').where('ma_mon', id).update({ hien_thi });
    return (await this.findById(id))!;
  },

  async updateAvailability(id: number, tinh_trang: DishAvailability): Promise<DishRecord> {
    await getDb()('mon').where('ma_mon', id).update({ tinh_trang });
    return (await this.findById(id))!;
  },

  async hasOrderHistory(id: number): Promise<boolean> {
    const row = await getDb()('mon_trong_don').where('ma_mon', id).first('ma_mtd');
    return Boolean(row);
  },

  async remove(id: number): Promise<void> {
    await getDb()('mon').where('ma_mon', id).del();
  },
};
