import { getDb } from '../../db/knex';
import { AppError } from '../../utils/errors';

interface HoaDonRow {
  ma_hoa_don: number;
  ma_phien: number;
  ma_tai_khoan_nhan_tien: number | null;
  tong_tien: string | number;
  hinh_thuc_khach_chon: 'Tiền mặt' | 'Chuyển khoản' | null;
  hinh_thuc_tt: 'Tiền mặt' | 'Chuyển khoản' | null;
  trang_thai: 'Chờ thanh toán' | 'Đã thanh toán' | 'Đã huỷ';
  thoi_gian: Date;
  nguoi_xac_nhan: number | null;
  thoi_gian_xac_nhan: Date | null;
  da_bao_da_chuyen_khoan: boolean;
  thoi_gian_bao_chuyen_khoan: Date | null;
  snapshot_ngan_hang: string | null;
  snapshot_so_tai_khoan: string | null;
  snapshot_ten_chu: string | null;
}

function serializeHoaDon(row: HoaDonRow) {
  return {
    ...row,
    tong_tien: Number(row.tong_tien),
  };
}

export class HoaDonService {
  /**
   * Chốt phiên và tạo hoá đơn nguyên tử (U010, D1–D3, N4):
   * - Khoá dòng `PHIEN` bằng FOR UPDATE cùng lúc với `POST /api/don` để đơn gửi sát lúc chốt
   *   không bao giờ lọt vào hoá đơn đã chốt.
   * - Cập nhật `PHIEN` có điều kiện `WHERE trang_thai = 'Đang phục vụ'` -> `'Đã chốt'`
   *   và tạo `HOA_DON` (bảo vệ thêm bởi partial unique index `uq_hoa_don_cho_tt`).
   */
  async chotPhien(maPhien: number) {
    const db = getDb();
    return db.transaction(async (trx) => {
      const phien = await trx<{ ma_phien: number; ma_ban: number; trang_thai: string }>('phien')
        .select('ma_phien', 'ma_ban', 'trang_thai')
        .where('ma_phien', maPhien)
        .forUpdate()
        .first();

      if (!phien) {
        throw new AppError(404, 'PHIEN_NOT_FOUND', 'Không tìm thấy phiên phục vụ.');
      }

      if (phien.trang_thai !== 'Đang phục vụ') {
        throw new AppError(
          409,
          'SESSION_NOT_SERVING',
          'Phiên đã được chốt hoặc đã đóng, không thể chốt lại.',
        );
      }

      const subtotalRow = await trx('mon_trong_don as mtd')
        .join('don as d', 'd.ma_don', 'mtd.ma_don')
        .where('d.ma_phien', maPhien)
        .andWhereNot('mtd.trang_thai', 'Huỷ')
        .select(
          trx.raw('COALESCE(SUM(mtd.so_luong * mtd.don_gia_luc_dat), 0)::BIGINT AS tam_tinh'),
          trx.raw('COUNT(mtd.ma_mtd)::INTEGER AS active_item_count'),
        )
        .first<{ tam_tinh: string | number; active_item_count: number }>();

      const activeCount = Number(subtotalRow?.active_item_count ?? 0);
      if (activeCount === 0) {
        throw new AppError(
          422,
          'NO_ACTIVE_ITEMS',
          'Bàn chưa có món nào hợp lệ (chưa huỷ) để chốt hoá đơn.',
        );
      }

      const bankAccount = await trx<{
        ma_tai_khoan: number;
        ngan_hang: string;
        so_tai_khoan: string;
        ten_chu_tai_khoan: string;
      }>('tai_khoan_nhan_tien')
        .select('ma_tai_khoan', 'ngan_hang', 'so_tai_khoan', 'ten_chu_tai_khoan')
        .orderBy('ma_tai_khoan', 'desc')
        .first();

      const updatedPhienCount = await trx('phien')
        .where({ ma_phien: maPhien, trang_thai: 'Đang phục vụ' })
        .update({ trang_thai: 'Đã chốt' });

      if (updatedPhienCount === 0) {
        throw new AppError(409, 'SESSION_NOT_SERVING', 'Phiên vừa được chốt bởi thao tác khác.');
      }

      let createdHoaDon: HoaDonRow;
      try {
        const [inserted] = await trx<HoaDonRow>('hoa_don')
          .insert({
            ma_phien: maPhien,
            ma_tai_khoan_nhan_tien: bankAccount?.ma_tai_khoan ?? null,
            tong_tien: Number(subtotalRow?.tam_tinh ?? 0),
            trang_thai: 'Chờ thanh toán',
            snapshot_ngan_hang: bankAccount?.ngan_hang ?? null,
            snapshot_so_tai_khoan: bankAccount?.so_tai_khoan ?? null,
            snapshot_ten_chu: bankAccount?.ten_chu_tai_khoan ?? null,
          })
          .returning('*');
        createdHoaDon = inserted;
      } catch (err) {
        const pgErr = err as { code?: string; constraint?: string };
        if (pgErr?.code === '23505' && pgErr.constraint === 'uq_hoa_don_cho_tt') {
          throw new AppError(
            409,
            'PENDING_HOA_DON_EXISTS',
            'Phiên này đã có hoá đơn đang Chờ thanh toán.',
          );
        }
        throw err;
      }

      await trx('ban')
        .where('ma_ban', phien.ma_ban)
        .update({ trang_thai: 'Chờ thanh toán' });

      return serializeHoaDon(createdHoaDon);
    });
  }

  /**
   * Xác nhận thanh toán & đóng phiên nguyên tử (U011, D6–D7, A8, N4, TC-10):
   * - Khoá dòng HOA_DON và dùng điều kiện cập nhật nguyên tử `WHERE trang_thai = 'Chờ thanh toán'`.
   * - Nếu hai thu ngân bấm xác nhận cùng lúc -> chỉ 1 người thành công, người còn lại nhận 409 Conflict
   *   và transaction rollback, không bao giờ xảy ra trạng thái bàn Trống nhưng hoá đơn chưa thanh toán.
   */
  async confirmPayment(maHoaDon: number, nguoiXacNhan: number) {
    const db = getDb();
    const now = new Date();

    return db.transaction(async (trx) => {
      const existing = await trx<HoaDonRow>('hoa_don')
        .where('ma_hoa_don', maHoaDon)
        .forUpdate()
        .first();

      if (!existing) {
        throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
      }

      // Cập nhật nguyên tử có điều kiện WHERE trang_thai = 'Chờ thanh toán'
      const [updatedHoaDon] = await trx<HoaDonRow>('hoa_don')
        .where({ ma_hoa_don: maHoaDon, trang_thai: 'Chờ thanh toán' })
        .update({
          trang_thai: 'Đã thanh toán',
          nguoi_xac_nhan: nguoiXacNhan,
          thoi_gian_xac_nhan: now,
        })
        .returning('*');

      if (!updatedHoaDon) {
        throw new AppError(
          409,
          'HOA_DON_ALREADY_PROCESSED',
          'Hoá đơn này đã được thu ngân khác xác nhận thanh toán hoặc đã bị huỷ.',
        );
      }

      const phien = await trx<{ ma_phien: number; ma_ban: number }>('phien')
        .select('ma_phien', 'ma_ban')
        .where('ma_phien', existing.ma_phien)
        .forUpdate()
        .first();

      if (!phien) {
        throw new AppError(404, 'PHIEN_NOT_FOUND', 'Không tìm thấy phiên của hoá đơn.');
      }

      await trx('phien').where('ma_phien', phien.ma_phien).update({
        trang_thai: 'Đã đóng',
        ma_truy_cap: null,
        thoi_gian_dong: now,
      });

      await trx('phien_token')
        .where('ma_phien', phien.ma_phien)
        .update({ con_hieu_luc: false });

      await trx('ban').where('ma_ban', phien.ma_ban).update({
        trang_thai: 'Trống',
        da_co_hoa_don: true,
      });

      return serializeHoaDon(updatedHoaDon);
    });
  }
}

export const hoaDonService = new HoaDonService();
