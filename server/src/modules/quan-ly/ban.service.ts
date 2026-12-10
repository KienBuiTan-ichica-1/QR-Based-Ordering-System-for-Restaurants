import crypto from 'crypto';
import QRCode from 'qrcode';
import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import { banRepository, type TableRecord } from './ban.repository';

function buildTableQrUrl(maQr: string | null): string | null {
  if (!maQr) return null;
  const baseUrl = env.CLIENT_URL.replace(/\/+$/, '');
  return `${baseUrl}/ban/${maQr}`;
}

function withQrUrl(table: TableRecord) {
  return {
    ...table,
    qr_url: buildTableQrUrl(table.ma_qr),
  };
}

export const banService = {
  async listTables() {
    const rows = await banRepository.listTables();
    return rows.map(withQrUrl);
  },

  async createTable(input: { ten_ban: string; khu_vuc: string }) {
    const tenBan = input.ten_ban.trim();
    const khuVuc = input.khu_vuc.trim();

    const duplicate = await banRepository.findTableByName(tenBan);
    if (duplicate) {
      throw new AppError(409, 'DUPLICATE_TABLE_NAME', `Tên bàn "${tenBan}" đã tồn tại.`);
    }

    const maQr = crypto.randomBytes(8).toString('hex');
    const created = await banRepository.createTable({
      ten_ban: tenBan,
      khu_vuc: khuVuc,
      ma_qr: maQr,
    });
    return withQrUrl(created);
  },

  async updateTable(id: number, input: { ten_ban: string; khu_vuc: string }) {
    const existing = await banRepository.findTableById(id);
    if (!existing) {
      throw new AppError(404, 'TABLE_NOT_FOUND', 'Không tìm thấy bàn.');
    }

    const tenBan = input.ten_ban.trim();
    const khuVuc = input.khu_vuc.trim();

    const duplicate = await banRepository.findTableByName(tenBan, id);
    if (duplicate) {
      throw new AppError(409, 'DUPLICATE_TABLE_NAME', `Tên bàn "${tenBan}" đã tồn tại.`);
    }

    const updated = await banRepository.updateTable(id, {
      ten_ban: tenBan,
      khu_vuc: khuVuc,
    });
    return withQrUrl(updated);
  },

  async removeTable(id: number) {
    const existing = await banRepository.findTableById(id);
    if (!existing) {
      throw new AppError(404, 'TABLE_NOT_FOUND', 'Không tìm thấy bàn.');
    }

    // E3, U013 4a: Không xoá bàn đang phục vụ hoặc chờ thanh toán
    if (existing.trang_thai === 'Đang phục vụ' || existing.trang_thai === 'Chờ thanh toán') {
      throw new AppError(
        409,
        'TABLE_IN_USE',
        `Không thể xoá bàn đang ở trạng thái "${existing.trang_thai}".`,
      );
    }

    // E3, U013 4b: Bàn đã từng có hoá đơn (hoặc phiên lịch sử) chuyển sang Ngừng sử dụng
    const history = await banRepository.hasSessionsOrInvoices(id);
    if (existing.da_co_hoa_don || history.hasInvoice || history.hasSession) {
      const deactivated = await banRepository.deactivateTable(id);
      return {
        action: 'deactivated' as const,
        message: 'Bàn đã có lịch sử phục vụ/hoá đơn nên được chuyển sang trạng thái Ngừng sử dụng.',
        ban: withQrUrl(deactivated),
      };
    }

    await banRepository.deleteTable(id);
    return {
      action: 'deleted' as const,
      message: 'Đã xoá bàn thành công.',
    };
  },

  async generateQrPng(id: number): Promise<{ buffer: Buffer; filename: string }> {
    const table = await banRepository.findTableById(id);
    if (!table) {
      throw new AppError(404, 'TABLE_NOT_FOUND', 'Không tìm thấy bàn.');
    }
    if (table.trang_thai === 'Ngừng sử dụng') {
      throw new AppError(409, 'TABLE_DEACTIVATED', 'Bàn đã ngừng sử dụng, không thể tải mã QR.');
    }
    const url = buildTableQrUrl(table.ma_qr);
    if (!url) {
      throw new AppError(409, 'MISSING_QR', 'Bàn chưa có mã QR.');
    }

    const buffer = await QRCode.toBuffer(url, {
      type: 'png',
      width: 480,
      margin: 2,
    });
    return { buffer, filename: `qr-ban-${table.ma_ban}.png` };
  },

  async regenerateQr(id: number) {
    const table = await banRepository.findTableById(id);
    if (!table) {
      throw new AppError(404, 'TABLE_NOT_FOUND', 'Không tìm thấy bàn.');
    }

    // E3, U013 3a: Chỉ tạo lại QR khi bàn đang Trống
    if (table.trang_thai !== 'Trống') {
      throw new AppError(
        409,
        'TABLE_NOT_EMPTY',
        `Chỉ có thể tạo lại mã QR khi bàn đang ở trạng thái Trống (hiện tại: ${table.trang_thai}).`,
      );
    }

    const newQrToken = crypto.randomBytes(8).toString('hex');
    const updated = await banRepository.updateQrToken(id, newQrToken);
    return withQrUrl(updated);
  },

  async getReceivingBankAccount() {
    const account = await banRepository.getReceivingBankAccount();
    return account ?? null;
  },

  async saveReceivingBankAccount(input: {
    ngan_hang: string;
    so_tai_khoan: string;
    ten_chu_tai_khoan: string;
  }) {
    return banRepository.upsertReceivingBankAccount({
      ngan_hang: input.ngan_hang.trim(),
      so_tai_khoan: input.so_tai_khoan.trim(),
      ten_chu_tai_khoan: input.ten_chu_tai_khoan.trim().toUpperCase(),
    });
  },
};
