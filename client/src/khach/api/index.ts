import { apiMock, ganCongCuMock } from './mock';
import { apiThat } from './that';

/**
 * CỬA DUY NHẤT để màn hình khách gọi API:  import { api } from '../../khach/api';  api.vaoBan(...)
 * Màn hình không cần biết đang dùng mock hay server thật.
 *
 * Đổi bằng VITE_DUNG_MOCK trong .env của client:  bỏ trống = mock (mặc định), 'false' = server thật.
 * Lưu ý: phần của Người A (phiên, đơn, hoá đơn) trên server đang là 501 — chạy thật thì
 * M01, M04, M05 hoạt động; M02, M03, M06, M07 cần Người A làm xong.
 */
export const DANG_DUNG_MOCK = import.meta.env.VITE_DUNG_MOCK !== 'false';
export const api = DANG_DUNG_MOCK ? apiMock : apiThat;
if (DANG_DUNG_MOCK && typeof window !== 'undefined') ganCongCuMock();

export { ApiError } from '../../lib/api';
export { chiTietLoi, maLoi } from './loi';
export type * from './kieu';
