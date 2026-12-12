import { ApiError } from '../../lib/api';

/**
 * Đọc lỗi từ khối catch. Mock và bản thật đều ném ApiError { status, code, details }.
 *   catch (e) { if (maLoi(e) === 'SAI_MA') ... chiTietLoi<{ soLanConLai: number }>(e)?.soLanConLai }
 */
export const maLoi = (e: unknown): string => (e instanceof ApiError ? e.code : 'LOI_KHONG_XAC_DINH');

/** Các trường riêng của lỗi (đã đổi sang camelCase), vd soLanConLai, giaMoi, goiY. */
export const chiTietLoi = <T extends object>(e: unknown): Partial<T> =>
  ((e instanceof ApiError ? e.details : undefined) ?? {}) as Partial<T>;
