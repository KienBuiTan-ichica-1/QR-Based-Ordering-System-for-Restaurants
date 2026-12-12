import { emitMonDoiTrangThai, emitMonHet } from '../../socket';
import { AppError } from '../../utils/errors';
import { bepRepository, type TinhTrangMonDb } from './bep.repository';

const TWO_MINUTES_MS = 2 * 60 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;

export class BepService {
  async getMonList(tab: 'dang-xu-ly' | 'vua-xong') {
    const now = Date.now();

    if (tab === 'vua-xong') {
      const tenMinutesAgo = new Date(now - TEN_MINUTES_MS);
      const rows = await bepRepository.findVuaXong(tenMinutesAgo);
      return rows.map((row) => ({
        ...row,
        is_moi: false,
      }));
    }

    const rows = await bepRepository.findDangXuLy();
    return rows.map((row) => ({
      ...row,
      is_moi: now - new Date(row.thoi_gian_gui).getTime() <= TWO_MINUTES_MS,
    }));
  }

  async updateMonTrangThai(maMtd: number, targetTrangThai: 'Đang làm' | 'Xong') {
    const existing = await bepRepository.findMonTrongDonById(maMtd);
    if (!existing) {
      throw new AppError(404, 'MON_TRONG_DON_NOT_FOUND', 'Không tìm thấy món trong đơn.');
    }

    const currentStatus = existing.trang_thai;
    const now = new Date();

    // Luật chuyển trạng thái (C3)
    if (currentStatus === 'Chờ') {
      if (targetTrangThai !== 'Đang làm') {
        throw new AppError(
          409,
          'INVALID_STATE_TRANSITION',
          'Món đang ở trạng thái Chờ chỉ có thể chuyển sang Đang làm.',
        );
      }
    } else if (currentStatus === 'Đang làm') {
      if (targetTrangThai !== 'Xong') {
        throw new AppError(
          409,
          'INVALID_STATE_TRANSITION',
          'Món đang ở trạng thái Đang làm chỉ có thể chuyển sang Xong.',
        );
      }
    } else if (currentStatus === 'Xong') {
      if (targetTrangThai !== 'Đang làm') {
        throw new AppError(
          409,
          'INVALID_STATE_TRANSITION',
          'Món đã Xong chỉ có thể hoàn tác về Đang làm trong vòng 10 phút.',
        );
      }
      const elapsedMs = now.getTime() - new Date(existing.thoi_gian_doi_trang_thai).getTime();
      if (elapsedMs > TEN_MINUTES_MS) {
        throw new AppError(
          409,
          'UNDO_WINDOW_EXPIRED',
          'Đã quá thời hạn 10 phút để hoàn tác món từ Xong về Đang làm.',
        );
      }
    } else {
      throw new AppError(
        409,
        'INVALID_STATE_TRANSITION',
        'Không thể đổi trạng thái của món đã Huỷ.',
      );
    }

    // Chống 2 đầu bếp bấm trùng cùng lúc (U008 kịch bản 2a)
    const updatedCount = await bepRepository.updateTrangThaiIfMatches(
      maMtd,
      currentStatus,
      targetTrangThai,
      now,
    );

    if (updatedCount === 0) {
      throw new AppError(
        409,
        'STATE_CONFLICT',
        'Trạng thái món vừa được đầu bếp khác cập nhật. Vui lòng tải lại.',
      );
    }

    const payload = {
      ma_mtd: maMtd,
      ma_don: existing.ma_don,
      ma_mon: existing.ma_mon,
      trang_thai: targetTrangThai,
      thoi_gian_doi_trang_thai: now.toISOString(),
    };

    emitMonDoiTrangThai(existing.ma_phien, payload);

    return payload;
  }

  async huyMonTrongDon(maMtd: number, nguoiHuy: number, lyDo: string) {
    const existing = await bepRepository.findMonTrongDonById(maMtd);
    if (!existing) {
      throw new AppError(404, 'MON_TRONG_DON_NOT_FOUND', 'Không tìm thấy món trong đơn.');
    }

    if (existing.phien_trang_thai !== 'Đang phục vụ') {
      throw new AppError(
        409,
        'SESSION_NOT_SERVING',
        'Chỉ có thể huỷ món khi phiên bàn đang ở trạng thái Đang phục vụ.',
      );
    }

    if (existing.trang_thai !== 'Chờ') {
      throw new AppError(
        409,
        'CANNOT_CANCEL_NON_PENDING',
        'Chỉ có thể huỷ món đang ở trạng thái Chờ.',
      );
    }

    const now = new Date();
    const updatedCount = await bepRepository.cancelMonTrongDonIfCho(
      maMtd,
      nguoiHuy,
      lyDo,
      now,
    );

    if (updatedCount === 0) {
      throw new AppError(
        409,
        'STATE_CONFLICT',
        'Món đã chuyển trạng thái trước khi kịp huỷ. Vui lòng tải lại.',
      );
    }

    const payload = {
      ma_mtd: maMtd,
      ma_don: existing.ma_don,
      ma_mon: existing.ma_mon,
      trang_thai: 'Huỷ' as const,
      nguoi_huy: nguoiHuy,
      ly_do_huy: lyDo,
      thoi_gian_huy: now.toISOString(),
      thoi_gian_doi_trang_thai: now.toISOString(),
    };

    emitMonDoiTrangThai(existing.ma_phien, payload);

    return payload;
  }

  async updateMonTinhTrang(maMon: number, tinhTrang: TinhTrangMonDb) {
    const existing = await bepRepository.findMonById(maMon);
    if (!existing) {
      throw new AppError(404, 'MON_NOT_FOUND', 'Không tìm thấy món ăn.');
    }

    const updated = await bepRepository.updateMonTinhTrang(maMon, tinhTrang);
    const monDangCho =
      tinhTrang === 'Hết' ? await bepRepository.findPendingItemsByMon(maMon) : [];

    const openPhienIds = await bepRepository.findOpenPhienIds();
    emitMonHet(openPhienIds, {
      ma_mon: maMon,
      tinh_trang: tinhTrang,
    });

    return {
      ma_mon: updated.ma_mon,
      ten_viet: updated.ten_viet,
      tinh_trang: updated.tinh_trang,
      mon_dang_cho: monDangCho,
    };
  }

  async getThucDonForBep() {
    return bepRepository.findThucDonForBep();
  }
}

export const bepService = new BepService();
