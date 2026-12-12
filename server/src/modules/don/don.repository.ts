import type { Knex } from 'knex';
import { getDb } from '../../db/knex';

export interface DonRow {
  ma_don: number;
  ma_phien: number;
  ma_yeu_cau: string;
  device_token: string;
  thoi_gian_gui: Date;
}

export interface MonTrongDonRow {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  so_luong: number;
  don_gia_luc_dat: string | number;
  ghi_chu: string | null;
  trang_thai: 'Chờ' | 'Đang làm' | 'Xong' | 'Huỷ';
  thoi_gian_doi_trang_thai: Date;
}

export interface MonOrderCheckRow {
  ma_mon: number;
  ten_viet: string;
  gia: string | number;
  tinh_trang: 'Còn' | 'Hết';
  hien_thi: 'Hiện' | 'Ẩn';
}

export class DonRepository {
  async withTransaction<T>(fn: (trx: Knex.Transaction) => Promise<T>): Promise<T> {
    const db = getDb();
    return db.transaction(fn);
  }

  async findByPhienAndRequestKey(
    maPhien: number,
    maYeuCau: string,
    trx?: Knex.Transaction,
  ): Promise<DonRow | undefined> {
    const db = trx ?? getDb();
    return db<DonRow>('don')
      .where({ ma_phien: maPhien, ma_yeu_cau: maYeuCau })
      .first();
  }

  async findItemsByDonId(
    maDon: number,
    trx?: Knex.Transaction,
  ): Promise<MonTrongDonRow[]> {
    const db = trx ?? getDb();
    return db<MonTrongDonRow>('mon_trong_don')
      .where('ma_don', maDon)
      .orderBy('ma_mtd', 'asc');
  }

  /**
   * Đếm số đơn của `device_token` trong 60 giây gần nhất,
   * tận dụng chỉ mục `idx_don_device_time (device_token, thoi_gian_gui)` (B4).
   */
  async countRecentOrdersByDevice(
    deviceToken: string,
    trx?: Knex.Transaction,
  ): Promise<number> {
    const db = trx ?? getDb();
    const row = await db('don')
      .where('device_token', deviceToken)
      .andWhereRaw("thoi_gian_gui > NOW() - INTERVAL '1 minute'")
      .count<{ count: string | number }>('ma_don as count')
      .first();
    return Number(row?.count ?? 0);
  }

  async findDishesByIds(
    maMonList: number[],
    trx?: Knex.Transaction,
  ): Promise<MonOrderCheckRow[]> {
    const db = trx ?? getDb();
    return db<MonOrderCheckRow>('mon')
      .select('ma_mon', 'ten_viet', 'gia', 'tinh_trang', 'hien_thi')
      .whereIn('ma_mon', maMonList);
  }
}

export const donRepository = new DonRepository();
