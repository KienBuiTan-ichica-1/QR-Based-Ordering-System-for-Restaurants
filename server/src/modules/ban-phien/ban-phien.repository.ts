import type { Knex } from 'knex';
import { getDb } from '../../db/knex';

export interface ThietBiRow {
  device_token: string;
  ngon_ngu: 'vi' | 'en';
  so_lan_sai_ma: number;
  khoa_den: Date | null;
  tao_luc: Date;
}

export interface PhienOpenRow {
  ma_phien: number;
  ma_ban: number;
  ma_truy_cap: string | null;
  trang_thai: 'Đang phục vụ' | 'Đã chốt' | 'Đã đóng';
}

export class BanPhienRepository {
  async withTransaction<T>(fn: (trx: Knex.Transaction) => Promise<T>): Promise<T> {
    const db = getDb();
    return db.transaction(fn);
  }

  /**
   * Đảm bảo bản ghi THIET_BI tồn tại và khoá dòng bằng FOR UPDATE để tránh race condition
   * khi cùng 1 thiết bị gửi nhiều request thử mã song song (A6).
   */
  async ensureAndLockThietBi(deviceToken: string, trx: Knex.Transaction): Promise<ThietBiRow> {
    await trx('thiet_bi')
      .insert({ device_token: deviceToken })
      .onConflict('device_token')
      .ignore();

    const row = await trx<ThietBiRow>('thiet_bi')
      .where('device_token', deviceToken)
      .forUpdate()
      .first();

    return row!;
  }

  async findOpenPhienByBanId(
    maBan: number,
    trx: Knex.Transaction,
  ): Promise<PhienOpenRow | undefined> {
    return trx<PhienOpenRow>('phien')
      .select('ma_phien', 'ma_ban', 'ma_truy_cap', 'trang_thai')
      .where('ma_ban', maBan)
      .andWhereNot('trang_thai', 'Đã đóng')
      .first();
  }

  async updateThietBiAttempts(
    deviceToken: string,
    soLanSaiMa: number,
    khoaDen: Date | null,
    trx: Knex.Transaction,
  ): Promise<void> {
    await trx('thiet_bi')
      .where('device_token', deviceToken)
      .update({
        so_lan_sai_ma: soLanSaiMa,
        khoa_den: khoaDen,
      });
  }

  async ensureActivePhienToken(
    deviceToken: string,
    maPhien: number,
    trx: Knex.Transaction,
  ): Promise<void> {
    const existing = await trx('phien_token')
      .select('ma_token')
      .where({
        device_token: deviceToken,
        ma_phien: maPhien,
        con_hieu_luc: true,
      })
      .first();

    if (!existing) {
      await trx('phien_token').insert({
        device_token: deviceToken,
        ma_phien: maPhien,
        con_hieu_luc: true,
      });
    }
  }
}

export const banPhienRepository = new BanPhienRepository();
