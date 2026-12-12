import type { Knex } from 'knex';
import { getDb } from '../../db/knex';
import type { DanhMuc, Mon } from './menu.types';

/**
 * REPOSITORY thực đơn: đọc DANH_MUC, MON, THE_VI, MON_THE_VI, BAN (PA3 4.2.1–4.2.6).
 * Chỉ đọc — thêm/sửa món là việc của Người C (module quan-ly).
 */
interface DongMon {
  ma_mon: number;
  ten_viet: string;
  ten_anh: string | null;
  mo_ta_viet: string | null;
  mo_ta_anh: string | null;
  nguyen_lieu_viet: string | null;
  nguyen_lieu_anh: string | null;
  hinh_anh: string | null;
  gia: string | number; // NUMERIC → driver pg trả về chuỗi
  ma_danh_muc: number;
  muc_cay: number;
  che_do_an: string | null;
  tinh_trang: string;
  hien_thi: string;
  the_vi: string[] | null;
}

const dongThanhMon = (d: DongMon): Mon => ({
  maMon: d.ma_mon,
  tenViet: d.ten_viet,
  tenAnh: d.ten_anh,
  moTaViet: d.mo_ta_viet,
  moTaAnh: d.mo_ta_anh,
  nguyenLieuViet: d.nguyen_lieu_viet,
  nguyenLieuAnh: d.nguyen_lieu_anh,
  hinhAnh: d.hinh_anh,
  gia: Number(d.gia),
  maDanhMuc: d.ma_danh_muc,
  mucCay: Number(d.muc_cay),
  cheDoAn: d.che_do_an,
  tinhTrang: d.tinh_trang,
  hienThi: d.hien_thi,
  theVi: d.the_vi ?? [],
});

export function taoKhoMenu(layDb: () => Knex = getDb) {
  return {
    async layDanhMuc(): Promise<DanhMuc[]> {
      const ds = await layDb()('danh_muc').select('ma_danh_muc', 'ten_viet', 'ten_anh').orderBy('ma_danh_muc');
      return ds.map((d) => ({ maDanhMuc: d.ma_danh_muc, tenViet: d.ten_viet, tenAnh: d.ten_anh }));
    },

    /** Tất cả món, kể cả Hết/Ẩn (service tự lọc), kèm mảng mã thẻ vị. */
    async layTatCaMon(): Promise<Mon[]> {
      const db = layDb();
      const ds: DongMon[] = await db('mon as m')
        .leftJoin('mon_the_vi as mtv', 'mtv.ma_mon', 'm.ma_mon')
        .leftJoin('the_vi as tv', 'tv.ma_the_vi', 'mtv.ma_the_vi')
        .select(
          'm.ma_mon',
          'm.ten_viet',
          'm.ten_anh',
          'm.mo_ta_viet',
          'm.mo_ta_anh',
          'm.nguyen_lieu_viet',
          'm.nguyen_lieu_anh',
          'm.hinh_anh',
          'm.gia',
          'm.ma_danh_muc',
          'm.muc_cay',
          'm.che_do_an',
          db.raw('m.tinh_trang::text AS tinh_trang'),
          db.raw('m.hien_thi::text AS hien_thi'),
          db.raw(
            "COALESCE(array_agg(tv.ma_code ORDER BY tv.ma_the_vi) FILTER (WHERE tv.ma_code IS NOT NULL), '{}') AS the_vi",
          ),
        )
        .groupBy('m.ma_mon')
        .orderBy([{ column: 'm.ma_danh_muc' }, { column: 'm.ma_mon' }]);
      return ds.map(dongThanhMon);
    },

    /**
     * Bàn khách quét QR có dùng được không?
     * `ban` là chuỗi trên URL /ban/:maQr: nhận cả ma_qr (chuỗi hex trên mã QR) lẫn ma_ban (số).
     * Bàn không tồn tại hoặc "Ngừng sử dụng" → false.
     */
    async banHopLe(ban: string): Promise<boolean> {
      const q = layDb()('ban').select('ma_ban').whereNot('trang_thai', 'Ngừng sử dụng');
      const dong = /^\d{1,9}$/.test(ban)
        ? await q.andWhere((w) => w.where('ma_qr', ban).orWhere('ma_ban', Number(ban))).first()
        : await q.andWhere('ma_qr', ban).first();
      return Boolean(dong);
    },
  };
}

export type KhoMenu = ReturnType<typeof taoKhoMenu>;
