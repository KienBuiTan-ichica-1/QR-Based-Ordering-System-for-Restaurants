import type { Knex } from 'knex';
import { getDb } from '../../db/knex';

export type HinhThucTtDb = 'Tiền mặt' | 'Chuyển khoản';
export type TrangThaiHoaDonDb = 'Chờ thanh toán' | 'Đã thanh toán' | 'Đã huỷ';
export type TrangThaiPhienDb = 'Đang phục vụ' | 'Đã chốt' | 'Đã đóng';

export interface ActiveCustomerSessionRow {
  ma_phien: number;
  ma_ban: number;
  ten_ban: string;
  trang_thai: TrangThaiPhienDb;
}

export interface HoaDonRow {
  ma_hoa_don: number;
  ma_phien: number;
  ma_tai_khoan_nhan_tien: number | null;
  tong_tien: string | number;
  hinh_thuc_khach_chon: HinhThucTtDb | null;
  hinh_thuc_tt: HinhThucTtDb | null;
  trang_thai: TrangThaiHoaDonDb;
  thoi_gian: Date;
  nguoi_xac_nhan: number | null;
  thoi_gian_xac_nhan: Date | null;
  da_bao_da_chuyen_khoan: boolean;
  thoi_gian_bao_chuyen_khoan: Date | null;
  snapshot_ngan_hang: string | null;
  snapshot_so_tai_khoan: string | null;
  snapshot_ten_chu: string | null;
}

export interface HoaDonWithBanRow extends HoaDonRow {
  ma_ban: number;
  ten_ban: string;
  phien_trang_thai: TrangThaiPhienDb;
}

export interface TaiKhoanNhanTienRow {
  ma_tai_khoan: number;
  ngan_hang: string;
  so_tai_khoan: string;
  ten_chu_tai_khoan: string;
}

export interface HoaDonMonItemRow {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  ten_mon: string;
  so_luong: number;
  don_gia_luc_dat: string | number;
  ghi_chu: string | null;
  trang_thai: 'Chờ' | 'Đang làm' | 'Xong' | 'Huỷ';
  ly_do_huy: string | null;
  thoi_gian_gui: Date;
}

export class HoaDonRepository {
  /**
   * Tìm phiên đang mở mà thiết bị có PHIEN_TOKEN còn hiệu lực (con_hieu_luc = TRUE).
   */
  async findActiveSessionByDevice(
    deviceToken: string,
    trx?: Knex.Transaction,
  ): Promise<ActiveCustomerSessionRow | undefined> {
    const db = trx ?? getDb();
    return db('phien_token as pt')
      .join('phien as p', 'p.ma_phien', 'pt.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .select<ActiveCustomerSessionRow>(
        'p.ma_phien',
        'p.ma_ban',
        'b.ten_ban',
        'p.trang_thai',
      )
      .where('pt.device_token', deviceToken)
      .andWhere('pt.con_hieu_luc', true)
      .andWhereNot('p.trang_thai', 'Đã đóng')
      .orderBy('pt.thoi_gian_cap', 'desc')
      .first();
  }

  /**
   * Kiểm tra thiết bị có PHIEN_TOKEN còn hiệu lực trên một ma_phien cụ thể hay không.
   */
  async hasActiveTokenForSession(
    deviceToken: string,
    maPhien: number,
    trx?: Knex.Transaction,
  ): Promise<boolean> {
    const db = trx ?? getDb();
    const row = await db('phien_token')
      .select('ma_token')
      .where({
        device_token: deviceToken,
        ma_phien: maPhien,
        con_hieu_luc: true,
      })
      .first();
    return Boolean(row);
  }

  /**
   * Kiểm tra thiết bị đã từng có PHIEN_TOKEN của phiên này (kể cả đã hết hiệu lực - D7).
   */
  async hasEverHadTokenForSession(deviceToken: string, maPhien: number): Promise<boolean> {
    const db = getDb();
    const row = await db('phien_token')
      .select('ma_token')
      .where({
        device_token: deviceToken,
        ma_phien: maPhien,
      })
      .first();
    return Boolean(row);
  }

  /**
   * Tính tổng tiền tạm (SUM(so_luong * don_gia_luc_dat)) và số lượng dòng chưa bị Huỷ của phiên.
   */
  async getSessionSubtotal(
    maPhien: number,
    trx?: Knex.Transaction,
  ): Promise<{ tam_tinh: number; active_item_count: number }> {
    const db = trx ?? getDb();
    const row = await db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .where('d.ma_phien', maPhien)
      .andWhereNot('mtd.trang_thai', 'Huỷ')
      .select(
        db.raw('COALESCE(SUM(mtd.so_luong * mtd.don_gia_luc_dat), 0)::BIGINT AS tam_tinh'),
        db.raw('COUNT(mtd.ma_mtd)::INTEGER AS active_item_count'),
      )
      .first<{ tam_tinh: string | number; active_item_count: number }>();

    return {
      tam_tinh: Number(row?.tam_tinh ?? 0),
      active_item_count: Number(row?.active_item_count ?? 0),
    };
  }

  async findLatestBankAccount(trx?: Knex.Transaction): Promise<TaiKhoanNhanTienRow | undefined> {
    const db = trx ?? getDb();
    return db<TaiKhoanNhanTienRow>('tai_khoan_nhan_tien')
      .select('ma_tai_khoan', 'ngan_hang', 'so_tai_khoan', 'ten_chu_tai_khoan')
      .orderBy('ma_tai_khoan', 'desc')
      .first();
  }

  async findHoaDonById(
    maHoaDon: number,
    trx?: Knex.Transaction,
  ): Promise<HoaDonWithBanRow | undefined> {
    const db = trx ?? getDb();
    return db('hoa_don as hd')
      .join('phien as p', 'p.ma_phien', 'hd.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .select<HoaDonWithBanRow>(
        'hd.*',
        'p.ma_ban',
        'b.ten_ban',
        'p.trang_thai as phien_trang_thai',
      )
      .where('hd.ma_hoa_don', maHoaDon)
      .first();
  }

  async findPendingHoaDonByBanId(maBan: number): Promise<HoaDonWithBanRow | undefined> {
    const db = getDb();
    return db('hoa_don as hd')
      .join('phien as p', 'p.ma_phien', 'hd.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .select<HoaDonWithBanRow>(
        'hd.*',
        'p.ma_ban',
        'b.ten_ban',
        'p.trang_thai as phien_trang_thai',
      )
      .where('p.ma_ban', maBan)
      .andWhere('hd.trang_thai', 'Chờ thanh toán')
      .orderBy('hd.thoi_gian', 'desc')
      .first();
  }

  /**
   * Lấy toàn bộ món trong đơn của một phiên (gồm cả món đã Huỷ để hiển thị gạch ngang).
   */
  async findMonItemsByPhien(maPhien: number): Promise<HoaDonMonItemRow[]> {
    const db = getDb();
    return db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('mon as m', 'm.ma_mon', 'mtd.ma_mon')
      .select<HoaDonMonItemRow[]>(
        'mtd.ma_mtd',
        'mtd.ma_don',
        'mtd.ma_mon',
        'm.ten_viet as ten_mon',
        'mtd.so_luong',
        'mtd.don_gia_luc_dat',
        'mtd.ghi_chu',
        'mtd.trang_thai',
        'mtd.ly_do_huy',
        'd.thoi_gian_gui',
      )
      .where('d.ma_phien', maPhien)
      .orderBy([
        { column: 'd.thoi_gian_gui', order: 'asc' },
        { column: 'mtd.ma_mtd', order: 'asc' },
      ]);
  }

  async updateCustomerPaymentMethod(
    maHoaDon: number,
    hinhThuc: HinhThucTtDb,
  ): Promise<HoaDonRow | undefined> {
    const db = getDb();
    const [updated] = await db<HoaDonRow>('hoa_don')
      .where({ ma_hoa_don: maHoaDon, trang_thai: 'Chờ thanh toán' })
      .update({
        hinh_thuc_khach_chon: hinhThuc,
        hinh_thuc_tt: hinhThuc,
      })
      .returning('*');
    return updated;
  }

  async updateCashierPaymentMethod(
    maHoaDon: number,
    hinhThuc: HinhThucTtDb,
  ): Promise<HoaDonRow | undefined> {
    const db = getDb();
    const [updated] = await db<HoaDonRow>('hoa_don')
      .where({ ma_hoa_don: maHoaDon, trang_thai: 'Chờ thanh toán' })
      .update({
        hinh_thuc_tt: hinhThuc,
      })
      .returning('*');
    return updated;
  }

  async markTransferReported(maHoaDon: number, now: Date): Promise<HoaDonRow | undefined> {
    const db = getDb();
    const [updated] = await db<HoaDonRow>('hoa_don')
      .where({ ma_hoa_don: maHoaDon, trang_thai: 'Chờ thanh toán' })
      .update({
        da_bao_da_chuyen_khoan: true,
        thoi_gian_bao_chuyen_khoan: now,
      })
      .returning('*');
    return updated;
  }

  /**
   * Chạy transaction nguyên tử (N4).
   */
  async withTransaction<T>(fn: (trx: Knex.Transaction) => Promise<T>): Promise<T> {
    const db = getDb();
    return db.transaction(fn);
  }
}

export const hoaDonRepository = new HoaDonRepository();
