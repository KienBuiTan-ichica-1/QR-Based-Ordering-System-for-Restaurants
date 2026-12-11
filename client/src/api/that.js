// Bản gọi API THẬT tới backend, theo PA3 mục 6.2 (bảng API phía khách).
// Tên hàm, tham số và dữ liệu trả về phải giống hệt bản mock (mock.js).
//
// Mọi dữ liệu đi qua doiRa / doiVao (xem doiDuLieu.js): server dùng snake_case và enum có dấu,
// giao diện dùng camelCase và mã không dấu.
//
// Ai làm phía server:
//   - menu, thiet-bi, ai/*                     → Người B (đã có trong /server)
//   - phien/*, don, hoa-don                    → Người A (chưa có: dùng mock trong lúc chờ)
import { LoiApi } from './LoiApi.js'
import { doiRa, doiVao } from './doiDuLieu.js'

async function goi(duongDan, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(duongDan, {
      method,
      // credentials: 'include' để trình duyệt gửi kèm cookie device_token.
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(doiRa(body)) : undefined,
    })
  } catch {
    // fetch chỉ ném lỗi khi không kết nối được (mất mạng, server tắt).
    throw new LoiApi(0, { loi: 'MAT_KET_NOI' })
  }
  if (res.status === 204) return null
  const duLieu = doiVao(await res.json().catch(() => ({})))
  if (!res.ok) throw new LoiApi(res.status, duLieu)
  return duLieu
}

const q = encodeURIComponent

export const apiThat = {
  // --- Thực đơn, ngôn ngữ (B-02) ---
  layThucDon: (ngonNgu, maBan) => goi(`/api/menu?lang=${q(ngonNgu)}${maBan ? `&ban=${q(maBan)}` : ''}`),
  doiNgonNgu: (ngonNgu) => goi('/api/thiet-bi/ngon-ngu', { method: 'PUT', body: { ngonNgu } }),

  // --- Phiên, đơn (Người A) ---
  layTrangThaiPhien: (maBan) => goi(`/api/phien/trang-thai?ban=${q(maBan)}`),
  vaoBan: (maBan, maTruyCap) => goi('/api/phien/vao', { method: 'POST', body: { maBan, maTruyCap } }),
  guiDon: (maYeuCau, mon, maBan) => goi('/api/don', { method: 'POST', body: { maYeuCau, mon, maBan } }),
  layDonCuaBan: (maBan, ngonNgu) => goi(`/api/phien/don?ban=${q(maBan)}&lang=${q(ngonNgu)}`),
  // PA3: phải gửi xac_nhan = true (khách đã xác nhận cảnh báo). Trả về hoá đơn vừa tạo.
  chotDon: (maBan) => goi('/api/phien/chot', { method: 'POST', body: { xacNhan: true, maBan } }),

  // --- Hoá đơn, thanh toán (Người A) ---
  layHoaDon: (maHoaDon) => goi(`/api/hoa-don/${q(maHoaDon)}`),
  chonHinhThuc: (maHoaDon, hinhThuc) => goi(`/api/hoa-don/${q(maHoaDon)}/hinh-thuc`, { method: 'PUT', body: { hinhThuc } }),
  async baoDaChuyenKhoan(maHoaDon) {
    const kq = await goi(`/api/hoa-don/${q(maHoaDon)}/da-chuyen-khoan`, { method: 'POST' })
    // PA3 không nói API này trả gì: nếu không trả hoá đơn thì đọc lại.
    return kq?.maHoaDon ? kq : apiThat.layHoaDon(maHoaDon)
  },

  // --- AI (B-08) ---
  // Tên trường gửi đi theo PA3: khau_vi, che_do_an, ngan_sach, ghi_chu, lang
  goiYMon: ({ theVi, cheDoAn, nganSach, ghiChu, ngonNgu }) =>
    goi('/api/ai/goi-y', { method: 'POST', body: { khauVi: theVi, cheDoAn, nganSach, ghiChu, lang: ngonNgu } }),
  hoiDap: (maMon, cauHoi, ngonNgu) => goi('/api/ai/hoi-dap', { method: 'POST', body: { maMon, cauHoi, lang: ngonNgu } }),
  layLuotAi: () => goi('/api/ai/luot'),
}
