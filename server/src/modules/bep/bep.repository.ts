import { getDb } from '../../db/knex';

export type TrangThaiMonDb = 'Chờ' | 'Đang làm' | 'Xong' | 'Huỷ';
export type TinhTrangMonDb = 'Còn' | 'Hết';

export interface BepMonRow {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  ten_mon: string;
  ma_phien: number;
  ma_ban: number;
  ten_ban: string;
  so_luong: number;
  ghi_chu: string | null;
  trang_thai: TrangThaiMonDb;
  thoi_gian_gui: Date;
  thoi_gian_doi_trang_thai: Date;
}

export interface MonTrongDonDetailRow {
  ma_mtd: number;
  ma_don: number;
  ma_mon: number;
  ma_phien: number;
  trang_thai: TrangThaiMonDb;
  thoi_gian_doi_trang_thai: Date;
  phien_trang_thai: 'Đang phục vụ' | 'Đã chốt' | 'Đã đóng';
}

export interface PendingMonRow {
  ma_mtd: number;
  ma_don: number;
  ma_phien: number;
  ten_ban: string;
  so_luong: number;
  ghi_chu: string | null;
  thoi_gian_gui: Date;
}

export interface MonBasicRow {
  ma_mon: number;
  ten_viet: string;
  tinh_trang: TinhTrangMonDb;
}

export class BepRepository {
  /**
   * Lấy danh sách món đang xử lý (Chờ / Đang làm) của các phiên chưa đóng,
   * sắp xếp theo thoi_gian_gui tăng dần (món gọi trước lên trước).
   */
  async findDangXuLy(): Promise<BepMonRow[]> {
    const db = getDb();
    return db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('phien as p', 'p.ma_phien', 'd.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .join('mon as m', 'm.ma_mon', 'mtd.ma_mon')
      .select<BepMonRow[]>(
        'mtd.ma_mtd',
        'mtd.ma_don',
        'mtd.ma_mon',
        'm.ten_viet as ten_mon',
        'd.ma_phien',
        'p.ma_ban',
        'b.ten_ban',
        'mtd.so_luong',
        'mtd.ghi_chu',
        'mtd.trang_thai',
        'd.thoi_gian_gui',
        'mtd.thoi_gian_doi_trang_thai',
      )
      .whereIn('mtd.trang_thai', ['Chờ', 'Đang làm'])
      .andWhereNot('p.trang_thai', 'Đã đóng')
      .orderBy([
        { column: 'd.thoi_gian_gui', order: 'asc' },
        { column: 'mtd.ma_mtd', order: 'asc' },
      ]);
  }

  /**
   * Lấy danh sách món vừa xong trong 10 phút gần nhất, sắp xếp mới nhất lên trên.
   */
  async findVuaXong(since: Date): Promise<BepMonRow[]> {
    const db = getDb();
    return db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('phien as p', 'p.ma_phien', 'd.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .join('mon as m', 'm.ma_mon', 'mtd.ma_mon')
      .select<BepMonRow[]>(
        'mtd.ma_mtd',
        'mtd.ma_don',
        'mtd.ma_mon',
        'm.ten_viet as ten_mon',
        'd.ma_phien',
        'p.ma_ban',
        'b.ten_ban',
        'mtd.so_luong',
        'mtd.ghi_chu',
        'mtd.trang_thai',
        'd.thoi_gian_gui',
        'mtd.thoi_gian_doi_trang_thai',
      )
      .where('mtd.trang_thai', 'Xong')
      .andWhere('mtd.thoi_gian_doi_trang_thai', '>=', since)
      .orderBy('mtd.thoi_gian_doi_trang_thai', 'desc');
  }

  async findMonTrongDonById(maMtd: number): Promise<MonTrongDonDetailRow | undefined> {
    const db = getDb();
    return db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('phien as p', 'p.ma_phien', 'd.ma_phien')
      .select<MonTrongDonDetailRow>(
        'mtd.ma_mtd',
        'mtd.ma_don',
        'mtd.ma_mon',
        'd.ma_phien',
        'mtd.trang_thai',
        'mtd.thoi_gian_doi_trang_thai',
        'p.trang_thai as phien_trang_thai',
      )
      .where('mtd.ma_mtd', maMtd)
      .first();
  }

  /**
   * Cập nhật trạng thái món có điều kiện WHERE trang_thai = expectedOldStatus
   * để chống 2 đầu bếp bấm trùng cùng lúc (U008 kịch bản 2a).
   */
  async updateTrangThaiIfMatches(
    maMtd: number,
    expectedOldStatus: TrangThaiMonDb,
    newStatus: TrangThaiMonDb,
    now: Date,
  ): Promise<number> {
    const db = getDb();
    return db('mon_trong_don')
      .where({ ma_mtd: maMtd, trang_thai: expectedOldStatus })
      .update({
        trang_thai: newStatus,
        thoi_gian_doi_trang_thai: now,
      });
  }

  /**
   * Huỷ món đang ở trạng thái Chờ với điều kiện WHERE trang_thai = 'Chờ'.
   */
  async cancelMonTrongDonIfCho(
    maMtd: number,
    nguoiHuy: number,
    lyDoHuy: string,
    now: Date,
  ): Promise<number> {
    const db = getDb();
    return db('mon_trong_don')
      .where({ ma_mtd: maMtd, trang_thai: 'Chờ' })
      .update({
        trang_thai: 'Huỷ',
        nguoi_huy: nguoiHuy,
        ly_do_huy: lyDoHuy,
        thoi_gian_huy: now,
        thoi_gian_doi_trang_thai: now,
      });
  }

  async findMonById(maMon: number): Promise<MonBasicRow | undefined> {
    const db = getDb();
    return db<MonBasicRow>('mon')
      .select('ma_mon', 'ten_viet', 'tinh_trang')
      .where('ma_mon', maMon)
      .first();
  }

  async updateMonTinhTrang(maMon: number, tinhTrang: TinhTrangMonDb): Promise<MonBasicRow> {
    const db = getDb();
    const [updated] = await db<MonBasicRow>('mon')
      .where('ma_mon', maMon)
      .update({ tinh_trang: tinhTrang })
      .returning(['ma_mon', 'ten_viet', 'tinh_trang']);
    return updated;
  }

  /**
   * Tìm các món trong đơn đang ở trạng thái Chờ của một ma_mon (trong phiên chưa đóng).
   */
  async findPendingItemsByMon(maMon: number): Promise<PendingMonRow[]> {
    const db = getDb();
    return db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('phien as p', 'p.ma_phien', 'd.ma_phien')
      .join('ban as b', 'b.ma_ban', 'p.ma_ban')
      .select<PendingMonRow[]>(
        'mtd.ma_mtd',
        'mtd.ma_don',
        'd.ma_phien',
        'b.ten_ban',
        'mtd.so_luong',
        'mtd.ghi_chu',
        'd.thoi_gian_gui',
      )
      .where('mtd.ma_mon', maMon)
      .andWhere('mtd.trang_thai', 'Chờ')
      .andWhereNot('p.trang_thai', 'Đã đóng')
      .orderBy('d.thoi_gian_gui', 'asc');
  }

  /**
   * Lấy danh sách ma_phien đang mở (chưa đóng) để phát sự kiện `mon:het`.
   */
  async findOpenPhienIds(): Promise<number[]> {
    const db = getDb();
    const rows = await db<{ ma_phien: number }>('phien')
      .select('ma_phien')
      .whereNot('trang_thai', 'Đã đóng');
    return rows.map((r) => r.ma_phien);
  }

  /**
   * Lấy danh sách món đang Hiện để bếp quản lý nhanh Còn/Hết.
   */
  async findThucDonForBep(): Promise<
    Array<{ ma_mon: number; ten_viet: string; tinh_trang: TinhTrangMonDb; ten_danh_muc: string }>
  > {
    const db = getDb();
    return db('mon as m')
      .join('danh_muc as dm', 'dm.ma_danh_muc', 'm.ma_danh_muc')
      .select('m.ma_mon', 'm.ten_viet', 'm.tinh_trang', 'dm.ten_viet as ten_danh_muc')
      .where('m.hien_thi', 'Hiện')
      .orderBy([
        { column: 'dm.ma_danh_muc', order: 'asc' },
        { column: 'm.ten_viet', order: 'asc' },
      ]);
  }
}

export const bepRepository = new BepRepository();
