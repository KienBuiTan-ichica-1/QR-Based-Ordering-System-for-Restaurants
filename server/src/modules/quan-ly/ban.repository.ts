import { getDb } from '../../db/knex';

export type TableStatus = 'Trống' | 'Đang phục vụ' | 'Chờ thanh toán' | 'Ngừng sử dụng';

export interface TableRecord {
  ma_ban: number;
  ten_ban: string;
  khu_vuc: string;
  trang_thai: TableStatus;
  ma_qr: string | null;
  da_co_hoa_don: boolean;
}

export interface ReceivingBankAccountRecord {
  ma_tai_khoan: number;
  ngan_hang: string;
  so_tai_khoan: string;
  ten_chu_tai_khoan: string;
}

export const banRepository = {
  async listTables(): Promise<TableRecord[]> {
    return getDb()<TableRecord>('ban').orderBy('ma_ban', 'asc');
  },

  async findTableById(id: number): Promise<TableRecord | undefined> {
    return getDb()<TableRecord>('ban').where('ma_ban', id).first();
  },

  async findTableByName(tenBan: string, excludeId?: number): Promise<TableRecord | undefined> {
    const query = getDb()<TableRecord>('ban').whereRaw('LOWER(ten_ban) = LOWER(?)', [tenBan]);
    if (excludeId) {
      query.andWhereNot('ma_ban', excludeId);
    }
    return query.first();
  },

  async createTable(data: {
    ten_ban: string;
    khu_vuc: string;
    ma_qr: string;
  }): Promise<TableRecord> {
    const [created] = await getDb()<TableRecord>('ban')
      .insert({
        ten_ban: data.ten_ban,
        khu_vuc: data.khu_vuc,
        trang_thai: 'Trống',
        ma_qr: data.ma_qr,
        da_co_hoa_don: false,
      })
      .returning('*');
    return created;
  },

  async updateTable(
    id: number,
    data: { ten_ban: string; khu_vuc: string },
  ): Promise<TableRecord> {
    const [updated] = await getDb()<TableRecord>('ban')
      .where('ma_ban', id)
      .update(data)
      .returning('*');
    return updated;
  },

  async updateQrToken(id: number, maQr: string): Promise<TableRecord> {
    const [updated] = await getDb()<TableRecord>('ban')
      .where('ma_ban', id)
      .update({ ma_qr: maQr })
      .returning('*');
    return updated;
  },

  async hasSessionsOrInvoices(id: number): Promise<{ hasInvoice: boolean; hasSession: boolean }> {
    const db = getDb();
    const [sessionRow, invoiceRow] = await Promise.all([
      db('phien').where('ma_ban', id).first('ma_phien'),
      db('hoa_don as hd')
        .join('phien as p', 'p.ma_phien', 'hd.ma_phien')
        .where('p.ma_ban', id)
        .first('hd.ma_hoa_don'),
    ]);
    return {
      hasSession: Boolean(sessionRow),
      hasInvoice: Boolean(invoiceRow),
    };
  },

  async deactivateTable(id: number): Promise<TableRecord> {
    const [updated] = await getDb()<TableRecord>('ban')
      .where('ma_ban', id)
      .update({ trang_thai: 'Ngừng sử dụng' })
      .returning('*');
    return updated;
  },

  async deleteTable(id: number): Promise<void> {
    await getDb()('ban').where('ma_ban', id).del();
  },

  async getReceivingBankAccount(): Promise<ReceivingBankAccountRecord | undefined> {
    return getDb()<ReceivingBankAccountRecord>('tai_khoan_nhan_tien')
      .orderBy('ma_tai_khoan', 'desc')
      .first();
  },

  async upsertReceivingBankAccount(data: {
    ngan_hang: string;
    so_tai_khoan: string;
    ten_chu_tai_khoan: string;
  }): Promise<ReceivingBankAccountRecord> {
    const existing = await this.getReceivingBankAccount();
    if (existing) {
      const [updated] = await getDb()<ReceivingBankAccountRecord>('tai_khoan_nhan_tien')
        .where('ma_tai_khoan', existing.ma_tai_khoan)
        .update(data)
        .returning('*');
      return updated;
    }
    const [created] = await getDb()<ReceivingBankAccountRecord>('tai_khoan_nhan_tien')
      .insert(data)
      .returning('*');
    return created;
  },
};
