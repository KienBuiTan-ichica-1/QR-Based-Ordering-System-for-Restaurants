// MOCK API: giả lập backend ngay trong trình duyệt, theo đúng docs/API-phia-khach.md.
// Mục đích: Người B làm giao diện ngay, không phải chờ Người A viết xong backend.
//
// Mock trả dữ liệu ĐÃ Ở DẠNG CỦA GIAO DIỆN (camelCase, mã enum không dấu), tức là
// giống hệt những gì api/that.js trả ra sau khi đổi bằng doiVao.
//
// Mock giả lập cả các luật nghiệp vụ mà giao diện cần xử lý:
//   - sai mã 5 lần bị khoá 5 phút (A6)
//   - gửi lại cùng maYeuCau không tạo đơn mới (B5)
//   - giá đổi → 409, món hết → 422 (B4)
//   - bếp làm món: Chờ → Đang làm (sau 8 giây) → Xong (sau 20 giây), có sự kiện realtime
//   - chốt đơn → hoá đơn → chọn hình thức → báo đã chuyển khoản → thu ngân xác nhận
//   - AI: 20 lượt/24 giờ, phải chọn ít nhất 1 tiêu chí, ngân sách tối đa mỗi món,
//     câu hỏi dị ứng trả lời cố định, hết lượt / AI lỗi → nội dung dự phòng
//
// "Trí nhớ" của server được lưu vào localStorage để tải lại trang không bị mất,
// giống server nhớ theo device_token.
//
// Mẹo thử nghiệm: mở DevTools → Console, gõ  __mock  để xem các lệnh, ví dụ:
//   __mock.doiGia(101, 60000)        đổi giá Phở bò tái → thử lỗi "giá đã đổi"
//   __mock.hetMon(301)               báo hết Trà đào → thử lỗi "món không còn"
//   __mock.huyMon(1, 'Hết nguyên liệu')   bếp huỷ món có maMtd = 1
//   __mock.xacNhanThanhToan()        thu ngân xác nhận đã nhận tiền (bàn 3) → M07 hiện lời cảm ơn
//   __mock.moLaiPhien()              thu ngân mở lại phiên → hoá đơn cũ bị huỷ
//   __mock.thuHoiPhien()             thu ngân cấp mã mới → thiết bị bị mời ra, phải nhập lại mã
//   __mock.aiLoi(true)               giả AI hỏng → thấy gợi ý dự phòng
//   __mock.hetLuotAi()               dùng hết 20 lượt AI → thấy gợi ý cơ bản / mô tả có sẵn
//   __mock.xoaTrangThai()            quên hết, về như lần đầu

import { LoiApi } from './LoiApi.js'
import { DANH_MUC, MON, BAN, TAI_KHOAN_NHAN_TIEN } from './duLieuMau.js'

const SO_LAN_SAI_TOI_DA = 5
const THOI_GIAN_KHOA_MS = 5 * 60 * 1000
// v2: đổi cấu trúc theo PA3 (hoá đơn theo mã, lượt AI theo 24 giờ). Đổi tên khoá để bỏ dữ liệu bản cũ.
const KHOA_LUU = 'mock_trang_thai_thiet_bi_v2'
const LUOT_AI_TOI_DA = 20
const MOT_NGAY_MS = 24 * 60 * 60 * 1000
// Bếp giả: sau bao lâu thì món chuyển trạng thái
export const BEP_BAT_DAU_MS = 8_000
export const BEP_XONG_MS = 20_000

// "Đường dây realtime" giả: mock phát sự kiện ở đây, realtime/useRealtimePhien.js nghe.
export const kenhGia = new EventTarget()
export const phat = (ten, duLieu) => kenhGia.dispatchEvent(new CustomEvent(ten, { detail: duLieu }))

// Giả lập độ trễ mạng để thấy được trạng thái "đang tải" trên giao diện.
const cho = (ms = 300) => new Promise((r) => setTimeout(r, ms))

const MAC_DINH = () => ({
  banDaVao: {}, // maBan → maPhien mà thiết bị đang có quyền (PHIEN_TOKEN còn hiệu lực)
  daTungVao: {}, // maBan → true: thiết bị từng vào bàn, được đọc hoá đơn kể cả sau khi bị thu hồi
  soLanSai: 0, khoaDen: null, donDaGui: {}, soDon: 800, soMtd: 0,
  don: {}, trangThaiPhien: {}, hoaDon: {}, soHoaDon: 5000, luotAi: [], aiLoi: false,
})
export function docTrangThai() {
  try {
    return { ...MAC_DINH(), ...JSON.parse(localStorage.getItem(KHOA_LUU)) }
  } catch {
    return MAC_DINH()
  }
}
function ghiTrangThai(tt) {
  localStorage.setItem(KHOA_LUU, JSON.stringify(tt))
}

// Chọn chữ theo ngôn ngữ; thiếu tiếng Anh thì lấy tiếng Việt (luật B8).
const chon = (obj, truong, ngonNgu) => obj[`${truong}_${ngonNgu}`] ?? obj[`${truong}_vi`]
const timMon = (maMon) => MON.find((m) => m.maMon === Number(maMon))

/** Trạng thái một món trong đơn: món bị huỷ giữ "Huy", còn lại tính theo thời gian đã gửi. */
export function trangThaiMon(m, thoiGianGui, bayGio = Date.now()) {
  if (m.huy) return 'Huy'
  const troiQua = bayGio - thoiGianGui
  if (troiQua < BEP_BAT_DAU_MS) return 'Cho'
  if (troiQua < BEP_XONG_MS) return 'DangLam'
  return 'Xong'
}

/** Thiết bị phải đang ở trong phiên của bàn, không thì 403 (giống server kiểm tra device_token). */
function batBuocTrongPhien(tt, maBan) {
  const ban = BAN[maBan]
  if (!ban || !ban.maPhien || tt.banDaVao[maBan] !== ban.maPhien) {
    throw new LoiApi(403, { loi: 'PHIEN_KHONG_HOP_LE' })
  }
}

/** Tìm hoá đơn theo mã; kiểm tra quyền như PA3 6.1. */
function layHoaDonCo(tt, maHoaDon, { chiDoc = false } = {}) {
  const hd = tt.hoaDon[maHoaDon]
  if (!hd) throw new LoiApi(404, { loi: 'KHONG_TIM_THAY' })
  // Đọc: thiết bị từng vào phiên là được (để thấy lời cảm ơn sau khi phiên đóng).
  // Ghi: phải còn quyền trong phiên.
  if (chiDoc) {
    if (!tt.daTungVao[hd.maBan]) throw new LoiApi(403, { loi: 'PHIEN_KHONG_HOP_LE' })
  } else batBuocTrongPhien(tt, hd.maBan)
  return hd
}

const hoaDonDangCho = (tt, maBan) =>
  Object.values(tt.hoaDon).find((h) => h.maBan === Number(maBan) && h.trangThai === 'ChoThanhToan')

// ---- Lượt AI: 20 lượt trong 24 giờ gần nhất (F9) ----
const luotConHan = (tt) => tt.luotAi.filter((t) => t > Date.now() - MOT_NGAY_MS)
const soLuotConLai = (tt) => LUOT_AI_TOI_DA - luotConHan(tt).length
/** Trừ 1 lượt. Hết lượt thì ném 429 kèm `khiHet` (nội dung dự phòng cho khách vẫn có thứ để xem). */
function dungLuotAi(tt, khiHet) {
  tt.luotAi = luotConHan(tt)
  if (tt.luotAi.length >= LUOT_AI_TOI_DA) {
    throw new LoiApi(429, { loi: 'HET_LUOT_AI', soLuotConLai: 0, ...khiHet() })
  }
  tt.luotAi.push(Date.now())
  return soLuotConLai(tt)
}

const TU_DI_UNG = ['dị ứng', 'di ung', 'allerg', 'đậu phộng', 'dau phong', 'peanut', 'gluten', 'lactose']

// Giống server/src/modules/ai/goiY.js: lọc theo chế độ ăn, ngân sách MỖI MÓN, xếp theo thẻ vị trùng.
function goiYCoBan({ theVi = [], cheDoAn = null, nganSach = null }) {
  return MON.filter((m) => m.tinhTrang === 'Con')
    .filter((m) => !cheDoAn || m.cheDoAn === cheDoAn)
    .filter((m) => !nganSach || m.gia <= nganSach)
    .map((m) => ({ m, trung: m.theVi.filter((v) => theVi.includes(v)) }))
    .filter((x) => theVi.length === 0 || x.trung.length > 0)
    .sort((a, b) => b.trung.length - a.trung.length || a.m.gia - b.m.gia)
    .slice(0, 5)
}

// Giống thongTinCoSan ở server: tên + mô tả + nguyên liệu của món.
function thongTinCoSan(mon, ngonNgu) {
  const nl = ngonNgu === 'en' ? 'Ingredients' : 'Nguyên liệu'
  return `${chon(mon, 'ten', ngonNgu)}: ${chon(mon, 'moTa', ngonNgu)}. ${nl}: ${chon(mon, 'nguyenLieu', ngonNgu)}.`
}

export const apiMock = {
  async layThucDon(ngonNgu = 'vi', maBan) {
    await cho()
    if (maBan !== undefined && (!BAN[maBan] || BAN[maBan].ngungSuDung)) {
      throw new LoiApi(404, { loi: 'BAN_KHONG_HOP_LE' })
    }
    return {
      danhMuc: DANH_MUC.map((d) => ({ maDanhMuc: d.maDanhMuc, ten: chon(d, 'ten', ngonNgu) })),
      mon: MON.map((m) => ({
        maMon: m.maMon,
        ten: chon(m, 'ten', ngonNgu),
        moTa: chon(m, 'moTa', ngonNgu),
        nguyenLieu: chon(m, 'nguyenLieu', ngonNgu),
        hinhAnh: null,
        gia: m.gia,
        maDanhMuc: m.maDanhMuc,
        theVi: m.theVi,
        mucCay: m.mucCay,
        cheDoAn: m.cheDoAn,
        tinhTrang: m.tinhTrang,
      })),
    }
  },

  async doiNgonNgu() {
    await cho(100)
    return null
  },

  // ---------------- Phiên, đơn (phần Người A) ----------------
  async layTrangThaiPhien(maBan) {
    await cho(150)
    const ban = BAN[maBan]
    if (!ban) throw new LoiApi(404, { loi: 'KHONG_TIM_THAY' })
    const tt = docTrangThai()
    const daVao = ban.maPhien && tt.banDaVao[maBan] === ban.maPhien
    return daVao
      ? { daVaoBan: true, maPhien: ban.maPhien, tenBan: ban.tenBan, trangThaiPhien: tt.trangThaiPhien[maBan] || 'DangPhucVu' }
      : { daVaoBan: false, tenBan: ban.tenBan }
  },

  async vaoBan(maBan, maTruyCap) {
    await cho()
    const tt = docTrangThai()
    const ban = BAN[maBan]

    // 1. Đang bị khoá thì từ chối luôn, kể cả nhập đúng mã (A6). PA3 6.1: khoá dùng mã HTTP 429.
    if (tt.khoaDen && Date.now() < tt.khoaDen) {
      throw new LoiApi(429, { loi: 'DANG_BI_KHOA', khoaDen: new Date(tt.khoaDen).toISOString() })
    }
    if (tt.khoaDen && Date.now() >= tt.khoaDen) {
      tt.khoaDen = null
      tt.soLanSai = 0
    }
    // 2. Bàn chưa mở thì không có mã nào đúng.
    if (!ban || !ban.maPhien) throw new LoiApi(409, { loi: 'BAN_CHUA_MO' })

    // 3. Sai mã: tăng bộ đếm, đủ 5 lần thì khoá.
    if (maTruyCap !== ban.maTruyCap) {
      tt.soLanSai += 1
      if (tt.soLanSai >= SO_LAN_SAI_TOI_DA) {
        tt.khoaDen = Date.now() + THOI_GIAN_KHOA_MS
        ghiTrangThai(tt)
        throw new LoiApi(429, { loi: 'DANG_BI_KHOA', khoaDen: new Date(tt.khoaDen).toISOString() })
      }
      ghiTrangThai(tt)
      throw new LoiApi(401, { loi: 'SAI_MA', soLanConLai: SO_LAN_SAI_TOI_DA - tt.soLanSai })
    }

    // 4. Đúng mã: nhớ thiết bị đã vào phiên này, đặt lại bộ đếm sai.
    tt.soLanSai = 0
    tt.banDaVao[maBan] = ban.maPhien
    tt.daTungVao[maBan] = true
    ghiTrangThai(tt)
    return { maPhien: ban.maPhien, tenBan: ban.tenBan }
  },

  async guiDon(maYeuCau, dsMon, maBan) {
    await cho(600)
    const tt = docTrangThai()
    batBuocTrongPhien(tt, maBan)

    // Chống gửi trùng (B5): cùng maYeuCau thì trả lại đúng đơn cũ.
    if (tt.donDaGui[maYeuCau]) return { maDon: tt.donDaGui[maYeuCau] }

    if (tt.trangThaiPhien[maBan] === 'DaChot') throw new LoiApi(403, { loi: 'PHIEN_DA_CHOT' })

    // Kiểm tra dữ liệu (server thật dùng zod).
    if (!Array.isArray(dsMon) || dsMon.length === 0 || dsMon.some((m) => m.soLuong < 1 || (m.ghiChu || '').length > 200)) {
      throw new LoiApi(400, { loi: 'DU_LIEU_KHONG_HOP_LE' })
    }
    // PA3 6.1: quá 20 món mỗi đơn là vi phạm quy tắc nghiệp vụ → 422.
    if (dsMon.reduce((s, m) => s + m.soLuong, 0) > 20) throw new LoiApi(422, { loi: 'QUA_20_MON' })

    // Món hết hoặc không tồn tại → 422.
    const khongCon = dsMon.filter((m) => timMon(m.maMon)?.tinhTrang !== 'Con').map((m) => m.maMon)
    if (khongCon.length) throw new LoiApi(422, { loi: 'MON_KHONG_CON', maMon: khongCon })

    // Giá khách thấy khác giá hiện tại → 409 kèm giá mới (B4).
    const giaMoi = dsMon
      .filter((m) => timMon(m.maMon).gia !== m.giaKhachThay)
      .map((m) => ({ maMon: m.maMon, gia: timMon(m.maMon).gia }))
    if (giaMoi.length) throw new LoiApi(409, { loi: 'GIA_DOI', giaMoi })

    tt.soDon += 1
    tt.donDaGui[maYeuCau] = tt.soDon
    const don = {
      maDon: tt.soDon,
      thoiGianGui: Date.now(),
      mon: dsMon.map((m) => ({
        maMtd: ++tt.soMtd,
        maMon: m.maMon,
        soLuong: m.soLuong,
        donGiaLucDat: timMon(m.maMon).gia, // giá tại thời điểm đặt (MON_TRONG_DON.don_gia_luc_dat)
        ghiChu: m.ghiChu || '',
        huy: null,
      })),
    }
    tt.don[maBan] = [...(tt.don[maBan] || []), don]
    ghiTrangThai(tt)
    phat('don:moi', { maBan, maDon: don.maDon })
    return { maDon: don.maDon }
  },

  async layDonCuaBan(maBan, ngonNgu = 'vi') {
    await cho(250)
    const tt = docTrangThai()
    batBuocTrongPhien(tt, maBan)
    const trangThaiPhien = tt.trangThaiPhien[maBan] || 'DangPhucVu'
    return {
      tenBan: BAN[maBan].tenBan,
      trangThaiPhien,
      // Đã chốt thì kèm mã hoá đơn để M06 mở được M07 (đề xuất bổ sung cho PA3).
      maHoaDon: trangThaiPhien === 'DaChot' ? hoaDonDangCho(tt, maBan)?.maHoaDon ?? null : null,
      don: (tt.don[maBan] || []).map((d) => ({
        maDon: d.maDon,
        thoiGianGui: new Date(d.thoiGianGui).toISOString(),
        mon: d.mon.map((m) => ({
          maMtd: m.maMtd,
          maMon: m.maMon,
          ten: chon(timMon(m.maMon), 'ten', ngonNgu),
          soLuong: m.soLuong,
          donGiaLucDat: m.donGiaLucDat,
          ghiChu: m.ghiChu,
          trangThai: trangThaiMon(m, d.thoiGianGui),
          lyDoHuy: m.huy?.lyDo || null,
        })),
      })),
    }
  },

  async chotDon(maBan) {
    await cho(400)
    const tt = docTrangThai()
    batBuocTrongPhien(tt, maBan)
    // Bấm Chốt hai lần (hoặc hai người cùng bàn cùng bấm) → trả lại hoá đơn đang có.
    const dangCo = hoaDonDangCho(tt, maBan)
    if (tt.trangThaiPhien[maBan] === 'DaChot' && dangCo) return dangCo
    const tongTien = (tt.don[maBan] || [])
      .flatMap((d) => d.mon)
      .filter((m) => !m.huy)
      .reduce((s, m) => s + m.donGiaLucDat * m.soLuong, 0)
    if (tongTien === 0) throw new LoiApi(409, { loi: 'CHUA_CO_MON' })
    tt.soHoaDon += 1
    const hd = {
      maHoaDon: tt.soHoaDon,
      maBan: Number(maBan),
      tongTien,
      hinhThucKhachChon: null,
      hinhThucTt: null,
      trangThai: 'ChoThanhToan',
      daBaoDaChuyenKhoan: false,
      // Sao chép tài khoản lúc chốt (D4): quản lý đổi tài khoản sau đó không ảnh hưởng hoá đơn này.
      snapshotNganHang: TAI_KHOAN_NHAN_TIEN.nganHang,
      snapshotSoTaiKhoan: TAI_KHOAN_NHAN_TIEN.soTaiKhoan,
      snapshotTenChu: TAI_KHOAN_NHAN_TIEN.tenChuTaiKhoan,
    }
    tt.hoaDon[hd.maHoaDon] = hd
    tt.trangThaiPhien[maBan] = 'DaChot'
    ghiTrangThai(tt)
    return hd
  },

  // ---------------- Hoá đơn (phần Người A) ----------------
  async layHoaDon(maHoaDon) {
    await cho(200)
    return layHoaDonCo(docTrangThai(), maHoaDon, { chiDoc: true })
  },

  async chonHinhThuc(maHoaDon, hinhThuc) {
    await cho(200)
    const tt = docTrangThai()
    const hd = layHoaDonCo(tt, maHoaDon)
    if (hd.trangThai !== 'ChoThanhToan') throw new LoiApi(409, { loi: 'HOA_DON_KHONG_HOP_LE' })
    if (!['TienMat', 'ChuyenKhoan'].includes(hinhThuc)) throw new LoiApi(400, { loi: 'DU_LIEU_KHONG_HOP_LE' })
    hd.hinhThucKhachChon = hinhThuc
    hd.hinhThucTt = hinhThuc
    ghiTrangThai(tt)
    return hd
  },

  async baoDaChuyenKhoan(maHoaDon) {
    await cho(300)
    const tt = docTrangThai()
    const hd = layHoaDonCo(tt, maHoaDon)
    if (hd.trangThai !== 'ChoThanhToan' || hd.hinhThucTt !== 'ChuyenKhoan') {
      throw new LoiApi(409, { loi: 'HOA_DON_KHONG_HOP_LE' })
    }
    hd.daBaoDaChuyenKhoan = true
    ghiTrangThai(tt)
    return hd
  },

  // ---------------- AI (giống server/src/modules/ai nhưng đơn giản hơn) ----------------
  async goiYMon({ theVi = [], cheDoAn = null, nganSach = null, ghiChu = '', ngonNgu = 'vi' }) {
    await cho(800)
    if (!theVi.length && !cheDoAn && !nganSach && !ghiChu.trim()) {
      throw new LoiApi(400, { loi: 'CHUA_CHON_TIEU_CHI' })
    }
    const tt = docTrangThai()
    const coBan = goiYCoBan({ theVi, cheDoAn, nganSach })
    const duPhong = () => coBan.map(({ m, trung }) => ({ maMon: m.maMon, lyDo: '', theViTrung: trung }))
    const conLai = dungLuotAi(tt, () => ({ goiY: duPhong(), duPhong: true }))
    ghiTrangThai(tt)
    if (tt.aiLoi) return { goiY: duPhong(), duPhong: true, soLuotConLai: conLai }
    const lyDo = ngonNgu === 'en' ? '(mock AI) A good match for your taste' : '(AI giả) Hợp với khẩu vị bạn chọn'
    return { goiY: coBan.map(({ m }) => ({ maMon: m.maMon, lyDo })), duPhong: false, soLuotConLai: conLai }
  },

  async hoiDap(maMon, cauHoi, ngonNgu = 'vi') {
    await cho(800)
    const mon = timMon(maMon)
    if (!mon) throw new LoiApi(404, { loi: 'KHONG_TIM_THAY_MON' })
    const tt = docTrangThai()
    const en = ngonNgu === 'en'
    if (TU_DI_UNG.some((tu) => cauHoi.normalize('NFC').toLowerCase().includes(tu))) {
      return {
        traLoi: en
          ? 'For allergy questions, please ask our staff directly so they can confirm the exact ingredients.'
          : 'Với câu hỏi về dị ứng, bạn vui lòng hỏi trực tiếp nhân viên để được xác nhận chính xác thành phần món.',
        loai: 'di-ung',
        soLuotConLai: soLuotConLai(tt),
      }
    }
    const conLai = dungLuotAi(tt, () => ({ traLoi: thongTinCoSan(mon, ngonNgu), loai: 'het-luot' }))
    ghiTrangThai(tt)
    if (tt.aiLoi) return { traLoi: thongTinCoSan(mon, ngonNgu), loai: 'du-phong', soLuotConLai: conLai }
    const ten = chon(mon, 'ten', ngonNgu)
    return {
      traLoi: en
        ? `(mock AI) About "${ten}": spice level ${mon.mucCay}/3, made with ${chon(mon, 'nguyenLieu', 'en').toLowerCase()}.`
        : `(AI giả) Món "${ten}": mức cay ${mon.mucCay}/3, làm từ ${chon(mon, 'nguyenLieu', 'vi').toLowerCase()}.`,
      loai: 'ai',
      soLuotConLai: conLai,
    }
  },

  async layLuotAi() {
    await cho(100)
    return { soLuotConLai: soLuotConLai(docTrangThai()) }
  },
}

// Công cụ thử nghiệm gắn vào window (chỉ có ở chế độ mock, không lộ ra khi chạy backend thật).
if (typeof window !== 'undefined' && import.meta.env?.VITE_DUNG_MOCK !== 'false') {
  const suaTrangThai = (sua) => {
    const tt = docTrangThai()
    const kq = sua(tt)
    ghiTrangThai(tt)
    return kq
  }
  window.__mock = {
    doiGia(maMon, gia) {
      timMon(maMon).gia = gia
      return `Đã đổi giá món ${maMon} thành ${gia}. Gửi đơn để thấy lỗi GIA_DOI.`
    },
    hetMon(maMon) {
      timMon(maMon).tinhTrang = 'Het'
      phat('mon:het', { maMon, tinhTrang: 'Het' })
      return `Món ${maMon} đã Hết. Gửi đơn có món này để thấy lỗi MON_KHONG_CON.`
    },
    huyMon(maMtd, lyDo = 'Hết nguyên liệu', maBan = 3) {
      return suaTrangThai((tt) => {
        const mon = (tt.don[maBan] || []).flatMap((d) => d.mon).find((m) => m.maMtd === maMtd)
        if (!mon) return `Không có món ${maMtd} ở bàn ${maBan}`
        mon.huy = { lyDo }
        setTimeout(() => phat('mon:doi_trang_thai', { maBan, maMtd, trangThai: 'Huy', lyDoHuy: lyDo }))
        return `Đã huỷ món ${maMtd}: ${lyDo}`
      })
    },
    // PA3 6.4: xác nhận → hoá đơn Đã thanh toán, đóng phiên, thu hồi token;
    // phát hoa_don:cap_nhat TRƯỚC rồi mới phát phien:thu_hoi.
    xacNhanThanhToan(maBan = 3) {
      return suaTrangThai((tt) => {
        const hd = hoaDonDangCho(tt, maBan)
        if (!hd) return 'Bàn chưa chốt đơn'
        hd.trangThai = 'DaThanhToan'
        delete tt.banDaVao[maBan]
        tt.don[maBan] = [] // phiên đã đóng; lần sau nhập mã là phiên mới
        delete tt.trangThaiPhien[maBan]
        setTimeout(() => {
          phat('hoa_don:cap_nhat', { maBan, maHoaDon: hd.maHoaDon, trangThai: 'DaThanhToan' })
          phat('phien:thu_hoi', { maBan })
        })
        return 'Thu ngân đã xác nhận thanh toán, phiên đã đóng'
      })
    },
    moLaiPhien(maBan = 3) {
      return suaTrangThai((tt) => {
        const hd = hoaDonDangCho(tt, maBan)
        if (!hd) return 'Bàn chưa chốt đơn'
        hd.trangThai = 'DaHuy'
        tt.trangThaiPhien[maBan] = 'DangPhucVu'
        setTimeout(() => phat('hoa_don:cap_nhat', { maBan, maHoaDon: hd.maHoaDon, trangThai: 'DaHuy' }))
        return 'Đã mở lại phiên, hoá đơn cũ chuyển Đã huỷ'
      })
    },
    thuHoiPhien(maBan = 3) {
      return suaTrangThai((tt) => {
        delete tt.banDaVao[maBan]
        setTimeout(() => phat('phien:thu_hoi', { maBan }))
        return 'Đã thu hồi quyền của thiết bị này. Khách phải nhập mã mới.'
      })
    },
    aiLoi(bat = true) {
      return suaTrangThai((tt) => {
        tt.aiLoi = bat
        return bat ? 'AI giả đang HỎNG → gợi ý dự phòng' : 'AI giả hoạt động lại'
      })
    },
    hetLuotAi() {
      return suaTrangThai((tt) => {
        tt.luotAi = Array(LUOT_AI_TOI_DA).fill(Date.now())
        return 'Đã dùng hết 20 lượt AI'
      })
    },
    xoaTrangThai() {
      localStorage.removeItem(KHOA_LUU)
      return 'Đã xoá trạng thái thiết bị giả. Tải lại trang.'
    },
  }
}
