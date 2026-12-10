import { getDb } from '../../db/knex';

export type StatsGranularity = 'ngay' | 'tuan' | 'thang';

export interface RevenueSeriesPoint {
  nhan: string;
  doanh_thu: number;
  so_hoa_don: number;
}

export interface PaymentMethodBreakdown {
  hinh_thuc: 'Tiền mặt' | 'Chuyển khoản' | 'Khác';
  so_hoa_don: number;
  doanh_thu: number;
}

export interface TopDishItem {
  ma_mon: number;
  ten_viet: string;
  ten_danh_muc_viet: string;
  so_luong_ban: number;
  doanh_thu: number;
}

export interface CategoryRevenueItem {
  ma_danh_muc: number;
  ten_viet: string;
  so_luong_ban: number;
  doanh_thu: number;
}

export interface StatisticsResult {
  ky: StatsGranularity;
  tu_ngay: string;
  den_ngay: string;
  tong_quan: {
    tong_doanh_thu: number;
    so_hoa_don: number;
    gia_tri_trung_binh: number;
    tong_mon_da_ban: number;
  };
  theo_hinh_thuc: PaymentMethodBreakdown[];
  doanh_thu_theo_ky: RevenueSeriesPoint[];
  mon_ban_chay: TopDishItem[];
  theo_danh_muc: CategoryRevenueItem[];
}

const BUCKET_SQL: Record<StatsGranularity, string> = {
  ngay: `TO_CHAR(COALESCE(hd.thoi_gian_xac_nhan, hd.thoi_gian), 'YYYY-MM-DD')`,
  tuan: `TO_CHAR(COALESCE(hd.thoi_gian_xac_nhan, hd.thoi_gian), 'IYYY-"W"IW')`,
  thang: `TO_CHAR(COALESCE(hd.thoi_gian_xac_nhan, hd.thoi_gian), 'YYYY-MM')`,
};

export const thongKeRepository = {
  /**
   * Chỉ thống kê các hoá đơn có trang_thai = 'Đã thanh toán'
   * và các món trong đơn có trang_thai <> 'Huỷ', tính theo don_gia_luc_dat.
   */
  async getStatistics(
    ky: StatsGranularity,
    fromDate: Date,
    toDateExclusive: Date,
  ): Promise<Omit<StatisticsResult, 'ky' | 'tu_ngay' | 'den_ngay'>> {
    const db = getDb();
    const bucketExpr = BUCKET_SQL[ky];
    const paidTimeFilter = `COALESCE(hd.thoi_gian_xac_nhan, hd.thoi_gian) >= ? AND COALESCE(hd.thoi_gian_xac_nhan, hd.thoi_gian) < ?`;

    const [summaryRow, paymentRows, seriesRows, topDishRows, categoryRows] = await Promise.all([
      db('hoa_don as hd')
        .where('hd.trang_thai', 'Đã thanh toán')
        .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
        .select(
          db.raw('COALESCE(SUM(hd.tong_tien), 0) as tong_doanh_thu'),
          db.raw('COUNT(hd.ma_hoa_don) as so_hoa_don'),
        )
        .first(),

      db('hoa_don as hd')
        .where('hd.trang_thai', 'Đã thanh toán')
        .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
        .select(
          db.raw(`COALESCE(hd.hinh_thuc_tt::text, 'Khác') as hinh_thuc`),
          db.raw('COUNT(hd.ma_hoa_don) as so_hoa_don'),
          db.raw('COALESCE(SUM(hd.tong_tien), 0) as doanh_thu'),
        )
        .groupByRaw(`COALESCE(hd.hinh_thuc_tt::text, 'Khác')`)
        .orderByRaw('doanh_thu DESC'),

      db('hoa_don as hd')
        .where('hd.trang_thai', 'Đã thanh toán')
        .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
        .select(
          db.raw(`${bucketExpr} as nhan`),
          db.raw('COALESCE(SUM(hd.tong_tien), 0) as doanh_thu'),
          db.raw('COUNT(hd.ma_hoa_don) as so_hoa_don'),
        )
        .groupByRaw(bucketExpr)
        .orderByRaw(`${bucketExpr} ASC`),

      db('mon_trong_don as mtd')
        .join('don as d', 'd.ma_don', 'mtd.ma_don')
        .join('hoa_don as hd', 'hd.ma_phien', 'd.ma_phien')
        .join('mon as m', 'm.ma_mon', 'mtd.ma_mon')
        .join('danh_muc as dm', 'dm.ma_danh_muc', 'm.ma_danh_muc')
        .where('hd.trang_thai', 'Đã thanh toán')
        .whereNot('mtd.trang_thai', 'Huỷ')
        .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
        .select(
          'm.ma_mon',
          'm.ten_viet',
          'dm.ten_viet as ten_danh_muc_viet',
          db.raw('COALESCE(SUM(mtd.so_luong), 0) as so_luong_ban'),
          db.raw('COALESCE(SUM(mtd.so_luong * mtd.don_gia_luc_dat), 0) as doanh_thu'),
        )
        .groupBy('m.ma_mon', 'm.ten_viet', 'dm.ten_viet')
        .orderByRaw('so_luong_ban DESC, doanh_thu DESC')
        .limit(10),

      db('mon_trong_don as mtd')
        .join('don as d', 'd.ma_don', 'mtd.ma_don')
        .join('hoa_don as hd', 'hd.ma_phien', 'd.ma_phien')
        .join('mon as m', 'm.ma_mon', 'mtd.ma_mon')
        .join('danh_muc as dm', 'dm.ma_danh_muc', 'm.ma_danh_muc')
        .where('hd.trang_thai', 'Đã thanh toán')
        .whereNot('mtd.trang_thai', 'Huỷ')
        .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
        .select(
          'dm.ma_danh_muc',
          'dm.ten_viet',
          db.raw('COALESCE(SUM(mtd.so_luong), 0) as so_luong_ban'),
          db.raw('COALESCE(SUM(mtd.so_luong * mtd.don_gia_luc_dat), 0) as doanh_thu'),
        )
        .groupBy('dm.ma_danh_muc', 'dm.ten_viet')
        .orderByRaw('doanh_thu DESC'),
    ]);

    const totalItemsRow = await db('mon_trong_don as mtd')
      .join('don as d', 'd.ma_don', 'mtd.ma_don')
      .join('hoa_don as hd', 'hd.ma_phien', 'd.ma_phien')
      .where('hd.trang_thai', 'Đã thanh toán')
      .whereNot('mtd.trang_thai', 'Huỷ')
      .whereRaw(paidTimeFilter, [fromDate, toDateExclusive])
      .select(db.raw('COALESCE(SUM(mtd.so_luong), 0) as tong_mon_da_ban'))
      .first();

    const tongDoanhThu = Number(summaryRow?.tong_doanh_thu ?? 0);
    const soHoaDon = Number(summaryRow?.so_hoa_don ?? 0);

    return {
      tong_quan: {
        tong_doanh_thu: tongDoanhThu,
        so_hoa_don: soHoaDon,
        gia_tri_trung_binh: soHoaDon > 0 ? Math.round(tongDoanhThu / soHoaDon) : 0,
        tong_mon_da_ban: Number(totalItemsRow?.tong_mon_da_ban ?? 0),
      },
      theo_hinh_thuc: paymentRows.map((row) => ({
        hinh_thuc:
          row.hinh_thuc === 'Tiền mặt' || row.hinh_thuc === 'Chuyển khoản'
            ? (row.hinh_thuc as 'Tiền mặt' | 'Chuyển khoản')
            : 'Khác',
        so_hoa_don: Number(row.so_hoa_don ?? 0),
        doanh_thu: Number(row.doanh_thu ?? 0),
      })),
      doanh_thu_theo_ky: seriesRows.map((row) => ({
        nhan: String(row.nhan),
        doanh_thu: Number(row.doanh_thu ?? 0),
        so_hoa_don: Number(row.so_hoa_don ?? 0),
      })),
      mon_ban_chay: topDishRows.map((row) => ({
        ma_mon: Number(row.ma_mon),
        ten_viet: String(row.ten_viet),
        ten_danh_muc_viet: String(row.ten_danh_muc_viet),
        so_luong_ban: Number(row.so_luong_ban ?? 0),
        doanh_thu: Number(row.doanh_thu ?? 0),
      })),
      theo_danh_muc: categoryRows.map((row) => ({
        ma_danh_muc: Number(row.ma_danh_muc),
        ten_viet: String(row.ten_viet),
        so_luong_ban: Number(row.so_luong_ban ?? 0),
        doanh_thu: Number(row.doanh_thu ?? 0),
      })),
    };
  },
};
