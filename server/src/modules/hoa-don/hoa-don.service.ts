import {
  emitBanDoiTrangThai,
  emitHoaDonCapNhat,
  emitPhienThuHoi,
} from '../../socket/emitters';
import { AppError } from '../../utils/errors';
import {
  hoaDonRepository,
  type HinhThucTtDb,
  type HoaDonRow,
} from './hoa-don.repository';

const BANK_NAME_TO_BIN: Record<string, string> = {
  vietcombank: '970436',
  vcb: '970436',
  vietinbank: '970415',
  bidv: '970418',
  agribank: '970405',
  techcombank: '970407',
  tcb: '970407',
  mbbank: '970422',
  'mb bank': '970422',
  mb: '970422',
  acb: '970416',
  vpbank: '970432',
  tpbank: '970423',
  sacombank: '970403',
  hdbank: '970437',
  vib: '970441',
  ocb: '970448',
  shb: '970443',
  msb: '970426',
};

export interface VietQrPayload {
  ngan_hang: string;
  ma_bin: string;
  so_tai_khoan: string;
  ten_chu: string;
  so_tien: number;
  noi_dung: string;
  qr_url: string;
}

function resolveBankBin(rawBank: string): string {
  const trimmed = rawBank.trim();
  const binMatch = trimmed.match(/^(\d{6})\b/);
  if (binMatch) {
    return binMatch[1];
  }
  const normalized = trimmed.toLowerCase();
  for (const [name, bin] of Object.entries(BANK_NAME_TO_BIN)) {
    if (normalized.includes(name)) {
      return bin;
    }
  }
  return encodeURIComponent(trimmed);
}

function buildVietQrPayload(hoaDon: HoaDonRow): VietQrPayload | null {
  if (
    !hoaDon.snapshot_ngan_hang ||
    !hoaDon.snapshot_so_tai_khoan ||
    !hoaDon.snapshot_ten_chu
  ) {
    return null;
  }

  const maBin = resolveBankBin(hoaDon.snapshot_ngan_hang);
  const soTien = Number(hoaDon.tong_tien);
  const noiDung = `HD${hoaDon.ma_hoa_don}`;
  const qrUrl = `https://img.vietqr.io/image/${maBin}-${encodeURIComponent(hoaDon.snapshot_so_tai_khoan)}-compact2.png?amount=${soTien}&addInfo=${encodeURIComponent(noiDung)}&accountName=${encodeURIComponent(hoaDon.snapshot_ten_chu)}`;

  return {
    ngan_hang: hoaDon.snapshot_ngan_hang,
    ma_bin: maBin,
    so_tai_khoan: hoaDon.snapshot_so_tai_khoan,
    ten_chu: hoaDon.snapshot_ten_chu,
    so_tien: soTien,
    noi_dung: noiDung,
    qr_url: qrUrl,
  };
}

function serializeHoaDon(row: HoaDonRow) {
  return {
    ma_hoa_don: row.ma_hoa_don,
    ma_phien: row.ma_phien,
    ma_tai_khoan_nhan_tien: row.ma_tai_khoan_nhan_tien,
    tong_tien: Number(row.tong_tien),
    hinh_thuc_khach_chon: row.hinh_thuc_khach_chon,
    hinh_thuc_tt: row.hinh_thuc_tt,
    trang_thai: row.trang_thai,
    thoi_gian: row.thoi_gian,
    nguoi_xac_nhan: row.nguoi_xac_nhan,
    thoi_gian_xac_nhan: row.thoi_gian_xac_nhan,
    da_bao_da_chuyen_khoan: row.da_bao_da_chuyen_khoan,
    thoi_gian_bao_chuyen_khoan: row.thoi_gian_bao_chuyen_khoan,
    snapshot_ngan_hang: row.snapshot_ngan_hang,
    snapshot_so_tai_khoan: row.snapshot_so_tai_khoan,
    snapshot_ten_chu: row.snapshot_ten_chu,
  };
}

export class HoaDonService {
  // ==========================================================================
  // 1. API PHÍA KHÁCH
  // ==========================================================================

  async getTamTinh(deviceToken: string) {
    const session = await hoaDonRepository.findActiveSessionByDevice(deviceToken);
    if (!session) {
      throw new AppError(403, 'NOT_IN_SESSION', 'Thiết bị chưa vào bàn hoặc phiên đã hết hiệu lực.');
    }

    const { tam_tinh, active_item_count } = await hoaDonRepository.getSessionSubtotal(
      session.ma_phien,
    );

    return {
      ma_phien: session.ma_phien,
      ma_ban: session.ma_ban,
      ten_ban: session.ten_ban,
      tam_tinh,
      so_mon_chua_huy: active_item_count,
    };
  }

  async chotPhien(deviceToken: string) {
    const result = await hoaDonRepository.withTransaction(async (trx) => {
      const activeSession = await hoaDonRepository.findActiveSessionByDevice(deviceToken, trx);
      if (!activeSession) {
        throw new AppError(
          403,
          'NOT_IN_SESSION',
          'Thiết bị chưa vào bàn hoặc phiên đã hết hiệu lực.',
        );
      }

      // Khoá dòng PHIEN để đảm bảo chốt phiên nguyên tử (N4)
      const lockedPhien = await trx<{
        ma_phien: number;
        ma_ban: number;
        trang_thai: string;
      }>('phien')
        .select('ma_phien', 'ma_ban', 'trang_thai')
        .where('ma_phien', activeSession.ma_phien)
        .forUpdate()
        .first();

      if (!lockedPhien || lockedPhien.trang_thai !== 'Đang phục vụ') {
        throw new AppError(
          409,
          'SESSION_NOT_SERVING',
          'Phiên không ở trạng thái Đang phục vụ hoặc đã được chốt trước đó.',
        );
      }

      const { tam_tinh, active_item_count } = await hoaDonRepository.getSessionSubtotal(
        lockedPhien.ma_phien,
        trx,
      );

      if (active_item_count === 0) {
        throw new AppError(
          422,
          'NO_ACTIVE_ITEMS',
          'Bàn chưa có món nào hợp lệ (chưa bị huỷ) để chốt hoá đơn.',
        );
      }

      const bankAccount = await hoaDonRepository.findLatestBankAccount(trx);

      const [createdHoaDon] = await trx<HoaDonRow>('hoa_don')
        .insert({
          ma_phien: lockedPhien.ma_phien,
          ma_tai_khoan_nhan_tien: bankAccount?.ma_tai_khoan ?? null,
          tong_tien: tam_tinh,
          trang_thai: 'Chờ thanh toán',
          snapshot_ngan_hang: bankAccount?.ngan_hang ?? null,
          snapshot_so_tai_khoan: bankAccount?.so_tai_khoan ?? null,
          snapshot_ten_chu: bankAccount?.ten_chu_tai_khoan ?? null,
        })
        .returning('*');

      await trx('phien')
        .where('ma_phien', lockedPhien.ma_phien)
        .update({ trang_thai: 'Đã chốt' });

      await trx('ban')
        .where('ma_ban', lockedPhien.ma_ban)
        .update({ trang_thai: 'Chờ thanh toán' });

      return {
        hoaDon: createdHoaDon,
        maBan: lockedPhien.ma_ban,
        tenBan: activeSession.ten_ban,
      };
    });

    emitBanDoiTrangThai({
      ma_ban: result.maBan,
      ten_ban: result.tenBan,
      trang_thai: 'Chờ thanh toán',
      ma_phien: result.hoaDon.ma_phien,
      da_bao_da_chuyen_khoan: false,
    });

    return serializeHoaDon(result.hoaDon);
  }

  async selectCustomerPaymentMethod(
    deviceToken: string,
    maHoaDon: number,
    hinhThuc: HinhThucTtDb,
  ) {
    const hoaDon = await hoaDonRepository.findHoaDonById(maHoaDon);
    if (!hoaDon) {
      throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
    }

    const hasToken = await hoaDonRepository.hasActiveTokenForSession(deviceToken, hoaDon.ma_phien);
    if (!hasToken) {
      throw new AppError(
        403,
        'FORBIDDEN_SESSION',
        'Thiết bị không có quyền thao tác trên hoá đơn của phiên này.',
      );
    }

    if (hoaDon.phien_trang_thai !== 'Đã chốt' || hoaDon.trang_thai !== 'Chờ thanh toán') {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Hoá đơn không còn ở trạng thái Chờ thanh toán.',
      );
    }

    if (hinhThuc === 'Chuyển khoản') {
      const qrCheck = buildVietQrPayload(hoaDon);
      if (!qrCheck) {
        throw new AppError(
          422,
          'BANK_ACCOUNT_NOT_CONFIGURED',
          'Nhà hàng chưa cấu hình tài khoản nhận tiền nên chưa thể tạo mã QR chuyển khoản. Vui lòng chọn Tiền mặt hoặc liên hệ thu ngân.',
        );
      }
    }

    const updated = await hoaDonRepository.updateCustomerPaymentMethod(maHoaDon, hinhThuc);
    if (!updated) {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Hoá đơn đã thay đổi trạng thái. Vui lòng tải lại.',
      );
    }

    const vietqr = hinhThuc === 'Chuyển khoản' ? buildVietQrPayload(updated) : null;

    return {
      hoa_don: serializeHoaDon(updated),
      vietqr,
    };
  }

  async reportTransfer(deviceToken: string, maHoaDon: number) {
    const hoaDon = await hoaDonRepository.findHoaDonById(maHoaDon);
    if (!hoaDon) {
      throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
    }

    const hasToken = await hoaDonRepository.hasActiveTokenForSession(deviceToken, hoaDon.ma_phien);
    if (!hasToken) {
      throw new AppError(
        403,
        'FORBIDDEN_SESSION',
        'Thiết bị không có quyền thao tác trên hoá đơn của phiên này.',
      );
    }

    if (hoaDon.phien_trang_thai !== 'Đã chốt' || hoaDon.trang_thai !== 'Chờ thanh toán') {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Hoá đơn không còn ở trạng thái Chờ thanh toán.',
      );
    }

    const now = new Date();
    const updated = await hoaDonRepository.markTransferReported(maHoaDon, now);
    if (!updated) {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Hoá đơn đã thay đổi trạng thái. Vui lòng tải lại.',
      );
    }

    emitBanDoiTrangThai({
      ma_ban: hoaDon.ma_ban,
      ten_ban: hoaDon.ten_ban,
      trang_thai: 'Chờ thanh toán',
      ma_phien: hoaDon.ma_phien,
      da_bao_da_chuyen_khoan: true,
    });

    return serializeHoaDon(updated);
  }

  async getHoaDonForCustomer(deviceToken: string, maHoaDon: number) {
    const hoaDon = await hoaDonRepository.findHoaDonById(maHoaDon);
    if (!hoaDon) {
      throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
    }

    // Cho phép thiết bị đã từng có PHIEN_TOKEN của phiên này, kể cả sau khi phiên đóng (D7)
    const allowed = await hoaDonRepository.hasEverHadTokenForSession(deviceToken, hoaDon.ma_phien);
    if (!allowed) {
      throw new AppError(
        403,
        'FORBIDDEN_HOA_DON',
        'Thiết bị không có quyền xem hoá đơn này.',
      );
    }

    return {
      ...serializeHoaDon(hoaDon),
      ma_ban: hoaDon.ma_ban,
      ten_ban: hoaDon.ten_ban,
      vietqr:
        hoaDon.hinh_thuc_tt === 'Chuyển khoản' && hoaDon.trang_thai === 'Chờ thanh toán'
          ? buildVietQrPayload(hoaDon)
          : null,
    };
  }

  // ==========================================================================
  // 2. API PHÍA THU NGÂN
  // ==========================================================================

  async getPendingHoaDonByBan(maBan: number) {
    const hoaDon = await hoaDonRepository.findPendingHoaDonByBanId(maBan);
    if (!hoaDon) {
      throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Bàn hiện không có hoá đơn Chờ thanh toán.');
    }

    const items = await hoaDonRepository.findMonItemsByPhien(hoaDon.ma_phien);

    return {
      ...serializeHoaDon(hoaDon),
      ma_ban: hoaDon.ma_ban,
      ten_ban: hoaDon.ten_ban,
      mon_trong_don: items.map((item) => ({
        ...item,
        don_gia_luc_dat: Number(item.don_gia_luc_dat),
        thanh_tien: item.trang_thai === 'Huỷ' ? 0 : item.so_luong * Number(item.don_gia_luc_dat),
      })),
    };
  }

  async updateCashierPaymentMethod(maHoaDon: number, hinhThuc: HinhThucTtDb) {
    const hoaDon = await hoaDonRepository.findHoaDonById(maHoaDon);
    if (!hoaDon) {
      throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
    }

    if (hoaDon.trang_thai !== 'Chờ thanh toán') {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Chỉ có thể đổi hình thức thanh toán cho hoá đơn đang Chờ thanh toán.',
      );
    }

    const updated = await hoaDonRepository.updateCashierPaymentMethod(maHoaDon, hinhThuc);
    if (!updated) {
      throw new AppError(
        409,
        'HOA_DON_NOT_PENDING',
        'Hoá đơn vừa thay đổi trạng thái. Vui lòng tải lại.',
      );
    }

    return serializeHoaDon(updated);
  }

  async confirmPayment(maHoaDon: number, nguoiXacNhan: number) {
    const now = new Date();

    const committed = await hoaDonRepository.withTransaction(async (trx) => {
      const lockedHoaDon = await trx<HoaDonRow>('hoa_don')
        .where('ma_hoa_don', maHoaDon)
        .forUpdate()
        .first();

      if (!lockedHoaDon) {
        throw new AppError(404, 'HOA_DON_NOT_FOUND', 'Không tìm thấy hoá đơn.');
      }

      // Chống 2 thu ngân xác nhận trùng cùng lúc (U011 kịch bản 4a)
      if (lockedHoaDon.trang_thai !== 'Chờ thanh toán') {
        throw new AppError(
          409,
          'HOA_DON_ALREADY_PROCESSED',
          lockedHoaDon.trang_thai === 'Đã thanh toán'
            ? 'Hoá đơn này đã được thu ngân khác xác nhận thanh toán.'
            : 'Hoá đơn đã bị huỷ và không thể xác nhận.',
        );
      }

      const phien = await trx<{ ma_phien: number; ma_ban: number }>('phien')
        .select('ma_phien', 'ma_ban')
        .where('ma_phien', lockedHoaDon.ma_phien)
        .forUpdate()
        .first();

      if (!phien) {
        throw new AppError(404, 'PHIEN_NOT_FOUND', 'Không tìm thấy phiên của hoá đơn.');
      }

      const ban = await trx<{ ma_ban: number; ten_ban: string }>('ban')
        .select('ma_ban', 'ten_ban')
        .where('ma_ban', phien.ma_ban)
        .forUpdate()
        .first();

      const [updatedHoaDon] = await trx<HoaDonRow>('hoa_don')
        .where('ma_hoa_don', maHoaDon)
        .update({
          trang_thai: 'Đã thanh toán',
          nguoi_xac_nhan: nguoiXacNhan,
          thoi_gian_xac_nhan: now,
        })
        .returning('*');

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

      return {
        hoaDon: updatedHoaDon,
        maBan: phien.ma_ban,
        tenBan: ban?.ten_ban,
      };
    });

    // Bắt buộc đúng thứ tự PA3 mục 6.4 (D7, A8):
    // 1) Phát `hoa_don:cap_nhat` tới phòng `phien:{ma_phien}` trước
    emitHoaDonCapNhat(committed.hoaDon.ma_phien, {
      ma_hoa_don: committed.hoaDon.ma_hoa_don,
      ma_phien: committed.hoaDon.ma_phien,
      trang_thai: 'Đã thanh toán',
      hinh_thuc_tt: committed.hoaDon.hinh_thuc_tt,
      thoi_gian_xac_nhan: committed.hoaDon.thoi_gian_xac_nhan,
    });

    // 2) Sau đó mới phát `phien:thu_hoi` và đưa toàn bộ socket rời phòng
    emitPhienThuHoi(committed.hoaDon.ma_phien);

    // 3) Phát `ban:doi_trang_thai` tới phòng `thu_ngan`
    emitBanDoiTrangThai({
      ma_ban: committed.maBan,
      ten_ban: committed.tenBan,
      trang_thai: 'Trống',
      ma_phien: null,
      ma_truy_cap: null,
      da_bao_da_chuyen_khoan: false,
    });

    return serializeHoaDon(committed.hoaDon);
  }

  async reopenSession(maPhien: number, xacNhanCanhBao?: boolean) {
    const committed = await hoaDonRepository.withTransaction(async (trx) => {
      const lockedPhien = await trx<{
        ma_phien: number;
        ma_ban: number;
        trang_thai: string;
        ma_truy_cap: string | null;
      }>('phien')
        .select('ma_phien', 'ma_ban', 'trang_thai', 'ma_truy_cap')
        .where('ma_phien', maPhien)
        .forUpdate()
        .first();

      if (!lockedPhien) {
        throw new AppError(404, 'PHIEN_NOT_FOUND', 'Không tìm thấy phiên phục vụ.');
      }

      if (lockedPhien.trang_thai !== 'Đã chốt') {
        throw new AppError(
          409,
          'SESSION_NOT_LOCKED',
          'Chỉ có thể mở lại phiên đang ở trạng thái Đã chốt.',
        );
      }

      const pendingHoaDon = await trx<HoaDonRow>('hoa_don')
        .where({ ma_phien: maPhien, trang_thai: 'Chờ thanh toán' })
        .forUpdate()
        .first();

      if (pendingHoaDon?.da_bao_da_chuyen_khoan && xacNhanCanhBao !== true) {
        throw new AppError(
          409,
          'TRANSFER_REPORTED_CONFIRM_REQUIRED',
          'Khách đã báo đã chuyển khoản cho hoá đơn này. Vui lòng gửi xac_nhan_canh_bao: true để xác nhận mở lại phiên.',
          { da_bao_da_chuyen_khoan: true, ma_hoa_don: pendingHoaDon.ma_hoa_don },
        );
      }

      if (pendingHoaDon) {
        await trx('hoa_don')
          .where('ma_hoa_don', pendingHoaDon.ma_hoa_don)
          .update({ trang_thai: 'Đã huỷ' });
      }

      await trx('phien')
        .where('ma_phien', maPhien)
        .update({ trang_thai: 'Đang phục vụ' });

      const [updatedBan] = await trx<{
        ma_ban: number;
        ten_ban: string;
        trang_thai: string;
      }>('ban')
        .where('ma_ban', lockedPhien.ma_ban)
        .update({ trang_thai: 'Đang phục vụ' })
        .returning(['ma_ban', 'ten_ban']);

      return {
        maPhien,
        maBan: lockedPhien.ma_ban,
        tenBan: updatedBan?.ten_ban,
        maTruyCap: lockedPhien.ma_truy_cap,
        cancelledHoaDonId: pendingHoaDon?.ma_hoa_don ?? null,
      };
    });

    if (committed.cancelledHoaDonId !== null) {
      emitHoaDonCapNhat(committed.maPhien, {
        ma_hoa_don: committed.cancelledHoaDonId,
        ma_phien: committed.maPhien,
        trang_thai: 'Đã huỷ',
      });
    }

    emitBanDoiTrangThai({
      ma_ban: committed.maBan,
      ten_ban: committed.tenBan,
      trang_thai: 'Đang phục vụ',
      ma_phien: committed.maPhien,
      ma_truy_cap: committed.maTruyCap,
      da_bao_da_chuyen_khoan: false,
    });

    return {
      ma_phien: committed.maPhien,
      ma_ban: committed.maBan,
      trang_thai_phien: 'Đang phục vụ',
      trang_thai_ban: 'Đang phục vụ',
      ma_hoa_don_da_huy: committed.cancelledHoaDonId,
    };
  }
}

export const hoaDonService = new HoaDonService();
