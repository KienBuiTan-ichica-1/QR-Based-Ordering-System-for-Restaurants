import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import { donRepository, type DonRow, type MonTrongDonRow } from './don.repository';

export interface CreateDonItemInput {
  ma_mon: number;
  so_luong: number;
  ghi_chu?: string | null;
  gia_khach_thay: number;
}

export interface CreateDonInput {
  ma_phien: number;
  device_token: string;
  ma_yeu_cau: string;
  items: CreateDonItemInput[];
}

function serializeOrder(don: DonRow, items: MonTrongDonRow[]) {
  return {
    ma_don: don.ma_don,
    ma_phien: don.ma_phien,
    ma_yeu_cau: don.ma_yeu_cau,
    device_token: don.device_token,
    thoi_gian_gui: don.thoi_gian_gui,
    mon_trong_don: items.map((item) => ({
      ma_mtd: item.ma_mtd,
      ma_don: item.ma_don,
      ma_mon: item.ma_mon,
      so_luong: item.so_luong,
      don_gia_luc_dat: Number(item.don_gia_luc_dat),
      ghi_chu: item.ghi_chu,
      trang_thai: item.trang_thai,
      thoi_gian_doi_trang_thai: item.thoi_gian_doi_trang_thai,
    })),
  };
}

export class DonService {
  /**
   * Tạo đơn gọi món mới (U004, B3–B5, N4):
   * 1) Kiểm tra idempotency `(ma_phien, ma_yeu_cau)` trước — nếu trùng trả đơn cũ, KHÔNG tính rate limit.
   * 2) Kiểm tra rate limit 5 đơn/phút/thiết bị qua chỉ mục `(device_token, thoi_gian_gui)`.
   * 3) Kiểm tra phiên đang 'Đang phục vụ', món Còn & Hiện, và đối chiếu `gia_khach_thay` (B4).
   * 4) Tạo `DON` + `MON_TRONG_DON` nguyên tử trong cùng 1 transaction.
   */
  async createOrder(input: CreateDonInput) {
    return donRepository.withTransaction(async (trx) => {
      // 1. Idempotency check (B5) — chạy TRƯỚC rate limit
      const existingDon = await donRepository.findByPhienAndRequestKey(
        input.ma_phien,
        input.ma_yeu_cau,
        trx,
      );
      if (existingDon) {
        const existingItems = await donRepository.findItemsByDonId(existingDon.ma_don, trx);
        return {
          reused: true,
          order: serializeOrder(existingDon, existingItems),
        };
      }

      // 2. Rate limit: tối đa 5 đơn / 60 giây / thiết bị (B4)
      const recentCount = await donRepository.countRecentOrdersByDevice(input.device_token, trx);
      if (recentCount >= env.ORDER_RATE_LIMIT_PER_MIN) {
        throw new AppError(
          429,
          'RATE_LIMIT_EXCEEDED',
          'Bạn gửi đơn quá nhanh, vui lòng đợi 1 phút rồi thử lại.',
        );
      }

      // 3. Khoá dòng phiên để đảm bảo phiên vẫn đang 'Đang phục vụ'
      const phien = await trx<{ ma_phien: number; trang_thai: string }>('phien')
        .select('ma_phien', 'trang_thai')
        .where('ma_phien', input.ma_phien)
        .forUpdate()
        .first();

      if (!phien || phien.trang_thai !== 'Đang phục vụ') {
        throw new AppError(
          403,
          'SESSION_STATE_FORBIDDEN',
          'Phiên bàn không còn ở trạng thái Đang phục vụ.',
        );
      }

      // 4. Kiểm tra món hợp lệ & phát hiện đổi giá (B4)
      const uniqueMonIds = Array.from(new Set(input.items.map((i) => i.ma_mon)));
      const dishes = await donRepository.findDishesByIds(uniqueMonIds, trx);
      const dishMap = new Map(dishes.map((d) => [d.ma_mon, d]));

      const changedPrices: Array<{
        ma_mon: number;
        ten_mon: string;
        gia_khach_thay: number;
        gia_moi: number;
      }> = [];

      for (const item of input.items) {
        const dish = dishMap.get(item.ma_mon);
        if (!dish || dish.hien_thi !== 'Hiện' || dish.tinh_trang !== 'Còn') {
          throw new AppError(
            422,
            'DISH_UNAVAILABLE',
            `Món #${item.ma_mon}${dish ? ` (${dish.ten_viet})` : ''} hiện đã hết hoặc ngừng phục vụ.`,
          );
        }

        const currentPrice = Number(dish.gia);
        if (currentPrice !== item.gia_khach_thay) {
          changedPrices.push({
            ma_mon: dish.ma_mon,
            ten_mon: dish.ten_viet,
            gia_khach_thay: item.gia_khach_thay,
            gia_moi: currentPrice,
          });
        }
      }

      if (changedPrices.length > 0) {
        throw new AppError(
          409,
          'PRICE_CHANGED',
          'Giá món trong giỏ đã thay đổi. Vui lòng kiểm tra giá mới và gửi lại đơn.',
          { changed_items: changedPrices },
        );
      }

      // 5. Lưu DON và MON_TRONG_DON (snapshot don_gia_luc_dat)
      const [createdDon] = await trx<DonRow>('don')
        .insert({
          ma_phien: input.ma_phien,
          ma_yeu_cau: input.ma_yeu_cau,
          device_token: input.device_token,
        })
        .returning('*');

      const createdItems = await trx<MonTrongDonRow>('mon_trong_don')
        .insert(
          input.items.map((item) => {
            const dish = dishMap.get(item.ma_mon)!;
            return {
              ma_don: createdDon.ma_don,
              ma_mon: item.ma_mon,
              so_luong: item.so_luong,
              don_gia_luc_dat: Number(dish.gia),
              ghi_chu: item.ghi_chu?.trim() || null,
              trang_thai: 'Chờ' as const,
            };
          }),
        )
        .returning('*');

      return {
        reused: false,
        order: serializeOrder(createdDon, createdItems),
      };
    });
  }
}

export const donService = new DonService();
