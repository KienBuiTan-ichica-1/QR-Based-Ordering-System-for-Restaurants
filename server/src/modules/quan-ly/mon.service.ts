import { AppError } from '../../utils/errors';
import { danhMucRepository } from './danh-muc.repository';
import {
  monRepository,
  type DishAvailability,
  type DishFilter,
  type DishPayload,
  type DishVisibility,
} from './mon.repository';
import { removeUploadedDishImage } from './upload';

function normalizeOptionalText(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface UpsertDishInput {
  ten_viet: string;
  ten_anh?: string | null;
  mo_ta_viet?: string | null;
  mo_ta_anh?: string | null;
  nguyen_lieu_viet?: string | null;
  nguyen_lieu_anh?: string | null;
  hinh_anh?: string | null;
  gia: number;
  ma_danh_muc: number;
  muc_cay?: number;
  che_do_an?: string | null;
  tinh_trang?: DishAvailability;
  hien_thi?: DishVisibility;
  the_vi_ids?: number[];
}

export const monService = {
  async listTasteTags() {
    return monRepository.listTasteTags();
  },

  async list(filter: DishFilter) {
    return monRepository.listDishes(filter);
  },

  async getById(id: number) {
    const dish = await monRepository.findById(id);
    if (!dish) {
      throw new AppError(404, 'DISH_NOT_FOUND', 'Không tìm thấy món ăn.');
    }
    return dish;
  },

  async create(input: UpsertDishInput) {
    const category = await danhMucRepository.findById(input.ma_danh_muc);
    if (!category) {
      throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Danh mục đã chọn không tồn tại.');
    }

    const uniqueTags = Array.from(new Set(input.the_vi_ids ?? []));
    const validTags = await monRepository.findValidTasteTagIds(uniqueTags);
    if (validTags.length !== uniqueTags.length) {
      throw new AppError(400, 'INVALID_TASTE_TAG', 'Có thẻ vị không tồn tại trong hệ thống.');
    }

    const payload: DishPayload = {
      ten_viet: input.ten_viet.trim(),
      ten_anh: normalizeOptionalText(input.ten_anh),
      mo_ta_viet: normalizeOptionalText(input.mo_ta_viet),
      mo_ta_anh: normalizeOptionalText(input.mo_ta_anh),
      nguyen_lieu_viet: normalizeOptionalText(input.nguyen_lieu_viet),
      nguyen_lieu_anh: normalizeOptionalText(input.nguyen_lieu_anh),
      hinh_anh: normalizeOptionalText(input.hinh_anh),
      gia: input.gia,
      ma_danh_muc: input.ma_danh_muc,
      muc_cay: input.muc_cay ?? 0,
      che_do_an: normalizeOptionalText(input.che_do_an),
      tinh_trang: input.tinh_trang ?? 'Còn',
      hien_thi: input.hien_thi ?? 'Hiện',
    };

    const dish = await monRepository.create(payload, uniqueTags);
    const warning = !payload.ten_anh
      ? 'Thiếu tên tiếng Anh: món sẽ hiển thị tên tiếng Việt khi khách chọn tiếng Anh.'
      : undefined;

    return { dish, warning };
  },

  async update(id: number, input: UpsertDishInput) {
    const existing = await monRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'DISH_NOT_FOUND', 'Không tìm thấy món ăn.');
    }

    const category = await danhMucRepository.findById(input.ma_danh_muc);
    if (!category) {
      throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Danh mục đã chọn không tồn tại.');
    }

    const uniqueTags = Array.from(new Set(input.the_vi_ids ?? []));
    const validTags = await monRepository.findValidTasteTagIds(uniqueTags);
    if (validTags.length !== uniqueTags.length) {
      throw new AppError(400, 'INVALID_TASTE_TAG', 'Có thẻ vị không tồn tại trong hệ thống.');
    }

    const payload: DishPayload = {
      ten_viet: input.ten_viet.trim(),
      ten_anh: normalizeOptionalText(input.ten_anh),
      mo_ta_viet: normalizeOptionalText(input.mo_ta_viet),
      mo_ta_anh: normalizeOptionalText(input.mo_ta_anh),
      nguyen_lieu_viet: normalizeOptionalText(input.nguyen_lieu_viet),
      nguyen_lieu_anh: normalizeOptionalText(input.nguyen_lieu_anh),
      hinh_anh:
        input.hinh_anh === undefined ? existing.hinh_anh : normalizeOptionalText(input.hinh_anh),
      gia: input.gia,
      ma_danh_muc: input.ma_danh_muc,
      muc_cay: input.muc_cay ?? existing.muc_cay,
      che_do_an: normalizeOptionalText(input.che_do_an),
      tinh_trang: input.tinh_trang ?? existing.tinh_trang,
      hien_thi: input.hien_thi ?? existing.hien_thi,
    };

    const dish = await monRepository.update(id, payload, uniqueTags);

    // Dọn ảnh cũ nếu ảnh đã bị thay thế hoặc gỡ bỏ
    if (existing.hinh_anh && existing.hinh_anh !== payload.hinh_anh) {
      await removeUploadedDishImage(existing.hinh_anh);
    }

    const warning = !payload.ten_anh
      ? 'Thiếu tên tiếng Anh: món sẽ hiển thị tên tiếng Việt khi khách chọn tiếng Anh.'
      : undefined;

    return { dish, warning };
  },

  async setVisibility(id: number, hien_thi: DishVisibility) {
    const existing = await monRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'DISH_NOT_FOUND', 'Không tìm thấy món ăn.');
    }
    return monRepository.updateVisibility(id, hien_thi);
  },

  async setAvailability(id: number, tinh_trang: DishAvailability) {
    const existing = await monRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'DISH_NOT_FOUND', 'Không tìm thấy món ăn.');
    }
    return monRepository.updateAvailability(id, tinh_trang);
  },

  async remove(id: number) {
    const existing = await monRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'DISH_NOT_FOUND', 'Không tìm thấy món ăn.');
    }

    // E2, PA3 mục 6.3: Món đã từng nằm trong đơn chỉ ẩn, không xoá hẳn -> trả 409
    const ordered = await monRepository.hasOrderHistory(id);
    if (ordered) {
      throw new AppError(
        409,
        'DISH_IN_ORDER_HISTORY',
        'Món đã từng nằm trong đơn nên không thể xoá hẳn. Vui lòng chuyển món sang trạng thái Ẩn.',
        { goi_y: 'Ẩn' },
      );
    }

    await monRepository.remove(id);
    if (existing.hinh_anh) {
      await removeUploadedDishImage(existing.hinh_anh);
    }
  },
};
