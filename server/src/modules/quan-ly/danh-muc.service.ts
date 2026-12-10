import { AppError } from '../../utils/errors';
import { danhMucRepository } from './danh-muc.repository';

export const danhMucService = {
  async list() {
    return danhMucRepository.listAll();
  },

  async create(input: { ten_viet: string; ten_anh?: string | null }) {
    return danhMucRepository.create({
      ten_viet: input.ten_viet.trim(),
      ten_anh: input.ten_anh?.trim() ? input.ten_anh.trim() : null,
    });
  },

  async update(id: number, input: { ten_viet: string; ten_anh?: string | null }) {
    const existing = await danhMucRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục.');
    }
    const updated = await danhMucRepository.update(id, {
      ten_viet: input.ten_viet.trim(),
      ten_anh: input.ten_anh?.trim() ? input.ten_anh.trim() : null,
    });
    return updated!;
  },

  async remove(id: number) {
    const existing = await danhMucRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Không tìm thấy danh mục.');
    }

    // E8, PA3 mục 6.3: Danh mục còn món thì không xoá được, trả 422
    const dishCount = await danhMucRepository.countDishes(id);
    if (dishCount > 0) {
      throw new AppError(
        422,
        'CATEGORY_HAS_DISHES',
        `Không thể xoá danh mục vì vẫn còn ${dishCount} món thuộc danh mục này.`,
      );
    }

    await danhMucRepository.remove(id);
  },
};
