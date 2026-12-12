import crypto from 'crypto';
import { AppError } from '../../utils/errors';
import { banPhienRepository } from './ban-phien.repository';

const MAX_ACCESS_CODE_ATTEMPTS = 5;
const ACCESS_CODE_LOCK_MS = 5 * 60 * 1000;

export type JoinPhienResult =
  | {
      status: 200;
      body: {
        ma_phien: number;
        ma_ban: number;
        trang_thai: string;
      };
    }
  | {
      status: 401;
      body: {
        code: 'INVALID_ACCESS_CODE';
        message: string;
        so_lan_con_lai: number;
      };
    }
  | {
      status: 429;
      body: {
        code: 'DEVICE_LOCKED';
        message: string;
        khoa_den: string;
      };
    };

export class BanPhienService {
  /**
   * Vào phiên bàn bằng mã truy cập 6 chữ số kèm chống dò mã (A5, A6, A7):
   * - Nếu `khoa_den > NOW()`: từ chối ngay (HTTP 429) kể cả khi lần này nhập đúng mã.
   * - Nếu nhập sai: tăng `so_lan_sai_ma`; đạt 5 lần -> đặt `khoa_den = NOW() + 5 phút` (HTTP 429),
   *   chưa tới 5 lần -> HTTP 401 kèm `so_lan_con_lai = 5 - so_lan_sai_ma`.
   * - Nếu nhập đúng (và không bị khoá): reset `so_lan_sai_ma = 0`, `khoa_den = NULL`
   *   và cấp `PHIEN_TOKEN` trong cùng 1 transaction.
   */
  async joinPhien(
    deviceToken: string,
    maBan: number,
    maTruyCap: string,
  ): Promise<JoinPhienResult> {
    return banPhienRepository.withTransaction(async (trx) => {
      const now = new Date();
      const thietBi = await banPhienRepository.ensureAndLockThietBi(deviceToken, trx);

      // 1. Nếu thiết bị đang bị khoá -> từ chối ngay kể cả khi nhập đúng mã (A6)
      if (thietBi.khoa_den && new Date(thietBi.khoa_den) > now) {
        return {
          status: 429,
          body: {
            code: 'DEVICE_LOCKED',
            message: 'Thiết bị đang bị tạm khoá nhập mã 5 phút do nhập sai nhiều lần.',
            khoa_den: new Date(thietBi.khoa_den).toISOString(),
          },
        };
      }

      // Nếu đã hết thời gian khoá cũ thì reset bộ đếm về 0 trước khi kiểm tra lần thử mới
      const currentAttempts =
        thietBi.khoa_den && new Date(thietBi.khoa_den) <= now ? 0 : thietBi.so_lan_sai_ma;

      const openPhien = await banPhienRepository.findOpenPhienByBanId(maBan, trx);
      const isCodeValid = Boolean(openPhien && openPhien.ma_truy_cap === maTruyCap);

      // 2. Sai mã truy cập (hoặc bàn chưa mở phiên)
      if (!isCodeValid || !openPhien) {
        const nextAttempts = currentAttempts + 1;
        if (nextAttempts >= MAX_ACCESS_CODE_ATTEMPTS) {
          const lockUntil = new Date(now.getTime() + ACCESS_CODE_LOCK_MS);
          await banPhienRepository.updateThietBiAttempts(deviceToken, nextAttempts, lockUntil, trx);
          return {
            status: 429,
            body: {
              code: 'DEVICE_LOCKED',
              message:
                'Bạn đã nhập sai mã truy cập 5 lần liên tiếp. Vui lòng thử lại sau 5 phút.',
              khoa_den: lockUntil.toISOString(),
            },
          };
        }

        await banPhienRepository.updateThietBiAttempts(deviceToken, nextAttempts, null, trx);
        const remaining = MAX_ACCESS_CODE_ATTEMPTS - nextAttempts;
        return {
          status: 401,
          body: {
            code: 'INVALID_ACCESS_CODE',
            message: `Mã truy cập không đúng. Bạn còn ${remaining} lần thử.`,
            so_lan_con_lai: remaining,
          },
        };
      }

      // 3. Đúng mã truy cập & không bị khoá -> reset đếm sai + cấp PHIEN_TOKEN trong cùng transaction
      await banPhienRepository.updateThietBiAttempts(deviceToken, 0, null, trx);
      await banPhienRepository.ensureActivePhienToken(deviceToken, openPhien.ma_phien, trx);

      return {
        status: 200,
        body: {
          ma_phien: openPhien.ma_phien,
          ma_ban: openPhien.ma_ban,
          trang_thai: openPhien.trang_thai,
        },
      };
    });
  }

  /**
   * Mở bàn Trống trong một transaction nguyên tử (U002, A3, N4):
   * - Khoá dòng BAN bằng FOR UPDATE và kiểm tra `trang_thai === 'Trống'` ngay trong transaction.
   * - Cập nhật BAN có điều kiện `WHERE trang_thai = 'Trống'` và chèn PHIEN (bảo vệ thêm bởi
   *   partial unique index `uq_phien_ban_chua_dong` trên PHIEN).
   * - Nếu hai thu ngân bấm mở cùng lúc -> người đến sau nhận HTTP 409 Conflict.
   */
  async openTable(maBan: number) {
    return banPhienRepository.withTransaction(async (trx) => {
      const ban = await trx<{ ma_ban: number; ten_ban: string; trang_thai: string }>('ban')
        .select('ma_ban', 'ten_ban', 'trang_thai')
        .where('ma_ban', maBan)
        .forUpdate()
        .first();

      if (!ban) {
        throw new AppError(404, 'BAN_NOT_FOUND', 'Không tìm thấy bàn.');
      }

      if (ban.trang_thai !== 'Trống') {
        throw new AppError(
          409,
          'TABLE_NOT_EMPTY',
          `Bàn ${ban.ten_ban} hiện đang ở trạng thái "${ban.trang_thai}", không thể mở mới.`,
        );
      }

      // Cập nhật điều kiện nguyên tử trên bảng BAN
      const updatedBanCount = await trx('ban')
        .where({ ma_ban: maBan, trang_thai: 'Trống' })
        .update({ trang_thai: 'Đang phục vụ' });

      if (updatedBanCount === 0) {
        throw new AppError(
          409,
          'TABLE_ALREADY_OPEN',
          'Bàn vừa được thu ngân khác mở. Vui lòng tải lại danh sách bàn.',
        );
      }

      // Sinh mã truy cập 6 chữ số và chèn PHIEN (thử lại nếu trùng ngẫu nhiên ma_truy_cap)
      let createdPhien:
        | { ma_phien: number; ma_ban: number; ma_truy_cap: string; trang_thai: string }
        | undefined;

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const maTruyCap = String(crypto.randomInt(100000, 1000000));
        try {
          const [inserted] = await trx('phien')
            .insert({
              ma_ban: maBan,
              ma_truy_cap: maTruyCap,
              trang_thai: 'Đang phục vụ',
            })
            .returning(['ma_phien', 'ma_ban', 'ma_truy_cap', 'trang_thai']);
          createdPhien = inserted;
          break;
        } catch (err) {
          const pgErr = err as { code?: string; constraint?: string };
          if (pgErr?.code === '23505') {
            if (pgErr.constraint === 'uq_phien_ban_chua_dong') {
              throw new AppError(
                409,
                'TABLE_ALREADY_OPEN',
                'Bàn đã có phiên chưa đóng. Không thể mở thêm phiên mới.',
              );
            }
            if (attempt < 4) continue;
          }
          throw err;
        }
      }

      if (!createdPhien) {
        throw new AppError(500, 'ACCESS_CODE_GENERATION_FAILED', 'Không thể sinh mã truy cập.');
      }

      return {
        ma_phien: createdPhien.ma_phien,
        ma_ban: createdPhien.ma_ban,
        ten_ban: ban.ten_ban,
        ma_truy_cap: createdPhien.ma_truy_cap,
        trang_thai: createdPhien.trang_thai,
      };
    });
  }
}

export const banPhienService = new BanPhienService();
