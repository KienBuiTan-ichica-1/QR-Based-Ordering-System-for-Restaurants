import { ApiError, apiRequest } from '../../lib/api';
import { doiRa, doiVao } from './doi-du-lieu';
import type { ApiKhach, DonCuaBan, HoaDon, KetQuaGoiY, KetQuaHoiDap, ThucDon, TrangThaiVaoBan } from './kieu';

/**
 * Bản gọi API THẬT tới backend, theo PA3 mục 6.2. Tên hàm, tham số, kết quả giống hệt mock.ts.
 *
 * Dùng apiRequest chung của nhóm (lib/api.ts: gửi cookie, ném ApiError { status, code, details }).
 * Thêm 2 việc:
 *   - đổi dữ liệu qua doiRa / doiVao (snake_case + enum có dấu ↔ camelCase + mã không dấu)
 *   - mất mạng (fetch ném TypeError) → ApiError(0, 'MAT_KET_NOI') để màn hình xử lý một kiểu
 *
 * Ai làm phía server:  menu, thiet-bi, ai/* → Người B (đã xong)
 *                      phien/*, don, hoa-don → Người A (đang là 501, dùng mock trong lúc chờ)
 */
async function goi<T>(duongDan: string, tuyChon: { method?: string; body?: unknown } = {}): Promise<T> {
  try {
    const kq = await apiRequest<unknown>(duongDan, {
      method: tuyChon.method,
      body: tuyChon.body === undefined ? undefined : doiRa(tuyChon.body),
    });
    return doiVao<T>(kq === '' ? null : kq); // 204 → apiRequest trả chuỗi rỗng
  } catch (e) {
    if (e instanceof ApiError) {
      // Các trường riêng của lỗi (so_luot_con_lai, goi_y, gia_moi...) nằm trong details.
      throw new ApiError(e.status, { code: e.code, message: e.message, details: doiVao(e.details) });
    }
    throw new ApiError(0, { code: 'MAT_KET_NOI', message: 'Không kết nối được máy chủ.' });
  }
}

const q = encodeURIComponent;

export const apiThat: ApiKhach = {
  // --- Người B ---
  layThucDon: (ngonNgu, ban) => goi<ThucDon>(`/api/menu?lang=${ngonNgu}${ban ? `&ban=${q(ban)}` : ''}`),
  doiNgonNgu: (ngonNgu) => goi<void>('/api/thiet-bi/ngon-ngu', { method: 'PUT', body: { ngonNgu } }),
  // Tên trường gửi đi theo PA3: khau_vi, che_do_an, ngan_sach, ghi_chu, lang
  goiYMon: ({ theVi, cheDoAn, nganSach, ghiChu, ngonNgu }) =>
    goi<KetQuaGoiY>('/api/ai/goi-y', { method: 'POST', body: { khauVi: theVi, cheDoAn, nganSach, ghiChu, lang: ngonNgu } }),
  hoiDap: (maMon, cauHoi, ngonNgu) =>
    goi<KetQuaHoiDap>('/api/ai/hoi-dap', { method: 'POST', body: { maMon, cauHoi, lang: ngonNgu } }),
  layLuotAi: () => goi<{ soLuotConLai: number }>('/api/ai/luot'),

  // --- Người A (đường dẫn theo PA3; `ban` là chuỗi trên URL QR) ---
  layTrangThaiPhien: (ban) => goi<TrangThaiVaoBan>(`/api/phien/trang-thai?ban=${q(ban)}`),
  vaoBan: (ban, maTruyCap) => goi('/api/phien/vao', { method: 'POST', body: { ban, maTruyCap } }),
  guiDon: (maYeuCau, mon, ban) => goi('/api/don', { method: 'POST', body: { maYeuCau, mon, ban } }),
  layDonCuaBan: (ban, ngonNgu) => goi<DonCuaBan>(`/api/phien/don?ban=${q(ban)}&lang=${ngonNgu}`),
  // PA3: phải gửi xac_nhan = true (khách đã xác nhận). Trả về hoá đơn vừa tạo.
  chotDon: (ban) => goi<HoaDon>('/api/phien/chot', { method: 'POST', body: { xacNhan: true, ban } }),
  layHoaDon: (maHoaDon) => goi<HoaDon>(`/api/hoa-don/${maHoaDon}`),
  chonHinhThuc: (maHoaDon, hinhThuc) =>
    goi<HoaDon>(`/api/hoa-don/${maHoaDon}/hinh-thuc`, { method: 'PUT', body: { hinhThuc } }),
  async baoDaChuyenKhoan(maHoaDon) {
    const kq = await goi<HoaDon | null>(`/api/hoa-don/${maHoaDon}/da-chuyen-khoan`, { method: 'POST' });
    // PA3 không nói API này trả gì: nếu không trả hoá đơn thì đọc lại.
    return kq?.maHoaDon ? kq : apiThat.layHoaDon(maHoaDon);
  },
};
