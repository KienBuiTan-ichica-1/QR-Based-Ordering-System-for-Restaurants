import { ApiError } from '../../lib/api';
import type { NgonNgu } from '../i18n';
import { docLuu } from '../tien-ich';
import { BAN, DANH_MUC, MON, TAI_KHOAN_NHAN_TIEN, type MonMau } from './du-lieu-mau';
import type { ApiKhach, HinhThucTt, HoaDon, TrangThaiMon, TrangThaiPhien } from './kieu';

/**
 * MOCK API: giả lập backend ngay trong trình duyệt, theo docs/API-phia-khach.md.
 * Để làm giao diện mà không phải chờ server (nhất là phần của Người A).
 *
 * Mock trả dữ liệu ĐÃ Ở DẠNG CỦA GIAO DIỆN (camelCase, mã enum không dấu) — giống hệt
 * những gì that.ts trả ra sau khi đổi bằng doiVao. Lỗi ném ApiError như server thật,
 * các trường riêng của lỗi nằm trong details.
 *
 * Luật nghiệp vụ được giả lập:
 *   - sai mã 5 lần bị khoá 5 phút (A6); gửi lại cùng maYeuCau không tạo đơn mới (B5)
 *   - giá đổi → 409 GIA_DOI, món hết → 422 MON_KHONG_CON, quá 20 món → 422 (B4)
 *   - bếp giả: Chờ → Đang làm (sau 8 giây) → Xong (sau 20 giây), có sự kiện realtime
 *   - chốt đơn → hoá đơn → chọn hình thức → báo đã chuyển khoản → thu ngân xác nhận
 *   - AI: 20 lượt / 24 giờ, phải có tiêu chí, ngân sách tối đa mỗi món, dị ứng trả lời cố định,
 *     hết lượt / AI lỗi → nội dung dự phòng
 * "Trí nhớ" lưu ở localStorage (tải lại trang không mất), giống server nhớ theo device_token.
 *
 * Mẹo thử nghiệm: mở DevTools → Console, gõ __mock để xem các lệnh (danh sách ở cuối tệp).
 */
const SO_LAN_SAI_TOI_DA = 5;
const THOI_GIAN_KHOA_MS = 5 * 60 * 1000;
const KHOA_LUU = 'mock_trang_thai_thiet_bi_v3';
const LUOT_AI_TOI_DA = 20;
const MOT_NGAY_MS = 24 * 60 * 60 * 1000;
export const BEP_BAT_DAU_MS = 8_000;
export const BEP_XONG_MS = 20_000;

/** "Đường dây realtime" giả: mock phát sự kiện ở đây, realtime.ts nghe. */
export const kenhGia = new EventTarget();
export const phat = (ten: string, duLieu: Record<string, unknown>) =>
  kenhGia.dispatchEvent(new CustomEvent(ten, { detail: duLieu }));

/** Giả độ trễ mạng để thấy được trạng thái "đang tải". */
const cho = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const loi = (status: number, code: string, details?: Record<string, unknown>) =>
  new ApiError(status, { code, message: code, details });

interface MonDaDat {
  maMtd: number;
  maMon: number;
  soLuong: number;
  donGiaLucDat: number;
  ghiChu: string;
  huy: { lyDo: string } | null;
}
interface DonDaGui {
  maDon: number;
  thoiGianGui: number;
  mon: MonDaDat[];
}
interface TrangThaiMock {
  banDaVao: Record<string, number>; // ban → maPhien thiết bị đang có quyền
  daTungVao: Record<number, boolean>; // maBan → từng vào (được đọc hoá đơn sau khi phiên đóng)
  soLanSai: number;
  khoaDen: number | null;
  donDaGui: Record<string, number>; // maYeuCau → maDon
  soDon: number;
  soMtd: number;
  don: Record<string, DonDaGui[]>;
  trangThaiPhien: Record<string, TrangThaiPhien>;
  hoaDon: Record<number, HoaDon>;
  soHoaDon: number;
  luotAi: number[];
  aiLoi: boolean;
}
const MAC_DINH = (): TrangThaiMock => ({
  banDaVao: {}, daTungVao: {}, soLanSai: 0, khoaDen: null, donDaGui: {}, soDon: 800, soMtd: 0,
  don: {}, trangThaiPhien: {}, hoaDon: {}, soHoaDon: 5000, luotAi: [], aiLoi: false,
});
export const docTrangThai = (): TrangThaiMock => ({ ...MAC_DINH(), ...docLuu(localStorage, KHOA_LUU, {}) });
const ghiTrangThai = (tt: TrangThaiMock) => localStorage.setItem(KHOA_LUU, JSON.stringify(tt));

/** Chọn chữ theo ngôn ngữ; thiếu tiếng Anh thì lấy tiếng Việt (B8). */
const chu = (vi: string, en: string | null, ngonNgu: NgonNgu) => (ngonNgu === 'en' && en ? en : vi);
const timMon = (maMon: number) => MON.find((m) => m.maMon === Number(maMon));

/** Trạng thái một món trong đơn: món huỷ giữ "Huy", còn lại tính theo thời gian đã gửi. */
export function trangThaiMon(m: MonDaDat, thoiGianGui: number, bayGio = Date.now()): TrangThaiMon {
  if (m.huy) return 'Huy';
  const troiQua = bayGio - thoiGianGui;
  if (troiQua < BEP_BAT_DAU_MS) return 'Cho';
  if (troiQua < BEP_XONG_MS) return 'DangLam';
  return 'Xong';
}

/** Thiết bị phải đang ở trong phiên của bàn, không thì 403 (giống server kiểm tra device_token). */
function batBuocTrongPhien(tt: TrangThaiMock, ban: string) {
  const b = BAN[ban];
  if (!b?.maPhien || tt.banDaVao[ban] !== b.maPhien) throw loi(403, 'PHIEN_KHONG_HOP_LE');
}

/** Đọc: thiết bị từng vào phiên là được (để thấy lời cảm ơn sau khi phiên đóng). Ghi: phải còn quyền. */
function layHoaDonCo(tt: TrangThaiMock, maHoaDon: number, chiDoc = false): HoaDon {
  const hd = tt.hoaDon[maHoaDon];
  if (!hd) throw loi(404, 'KHONG_TIM_THAY');
  const ban = Object.keys(BAN).find((k) => BAN[k].maBan === hd.maBan) ?? '';
  if (chiDoc ? !tt.daTungVao[hd.maBan] : tt.banDaVao[ban] !== BAN[ban]?.maPhien) throw loi(403, 'PHIEN_KHONG_HOP_LE');
  return hd;
}

const hoaDonDangCho = (tt: TrangThaiMock, ban: string) =>
  Object.values(tt.hoaDon).find((h) => h.maBan === BAN[ban]?.maBan && h.trangThai === 'ChoThanhToan');

// ---- Lượt AI: 20 lượt trong 24 giờ gần nhất (F9) ----
const luotConHan = (tt: TrangThaiMock) => tt.luotAi.filter((t) => t > Date.now() - MOT_NGAY_MS);
const soLuotConLai = (tt: TrangThaiMock) => LUOT_AI_TOI_DA - luotConHan(tt).length;
/** Trừ 1 lượt. Hết lượt thì ném 429 kèm `khiHet` trong details (khách vẫn có thứ để xem). */
function dungLuotAi(tt: TrangThaiMock, khiHet: () => Record<string, unknown>) {
  tt.luotAi = luotConHan(tt);
  if (tt.luotAi.length >= LUOT_AI_TOI_DA) throw loi(429, 'HET_LUOT_AI', { soLuotConLai: 0, ...khiHet() });
  tt.luotAi.push(Date.now());
  return soLuotConLai(tt);
}

const TU_DI_UNG = ['dị ứng', 'di ung', 'allerg', 'đậu phộng', 'dau phong', 'peanut', 'gluten', 'lactose'];

/** Giống server: lọc chế độ ăn, ngân sách MỖI MÓN, xếp theo số thẻ vị trùng rồi theo giá. */
function goiYCoBan(theVi: string[], cheDoAn: string | null, nganSach: number | null) {
  return MON.filter((m) => m.tinhTrang === 'Con')
    .filter((m) => !cheDoAn || m.cheDoAn === cheDoAn)
    .filter((m) => !nganSach || m.gia <= nganSach)
    .map((m) => ({ m, trung: m.theVi.filter((v) => theVi.includes(v)) }))
    .filter((x) => theVi.length === 0 || x.trung.length > 0)
    .sort((a, b) => b.trung.length - a.trung.length || a.m.gia - b.m.gia)
    .slice(0, 5);
}

const thongTinCoSan = (mon: MonMau, ngonNgu: NgonNgu) =>
  `${chu(mon.tenVi, mon.tenEn, ngonNgu)}: ${chu(mon.moTaVi, mon.moTaEn, ngonNgu)}. ` +
  `${ngonNgu === 'en' ? 'Ingredients' : 'Nguyên liệu'}: ${chu(mon.nguyenLieuVi, mon.nguyenLieuEn, ngonNgu)}.`;

export const apiMock: ApiKhach = {
  async layThucDon(ngonNgu, ban) {
    await cho();
    if (ban !== undefined && (!BAN[ban] || BAN[ban].ngungSuDung)) throw loi(404, 'BAN_KHONG_HOP_LE');
    return {
      danhMuc: DANH_MUC.map((d) => ({ maDanhMuc: d.maDanhMuc, ten: chu(d.tenVi, d.tenEn, ngonNgu) })),
      mon: MON.map((m) => ({
        maMon: m.maMon,
        ten: chu(m.tenVi, m.tenEn, ngonNgu),
        moTa: chu(m.moTaVi, m.moTaEn, ngonNgu),
        nguyenLieu: chu(m.nguyenLieuVi, m.nguyenLieuEn, ngonNgu),
        hinhAnh: null,
        gia: m.gia,
        maDanhMuc: m.maDanhMuc,
        theVi: m.theVi,
        mucCay: m.mucCay,
        cheDoAn: m.cheDoAn,
        tinhTrang: m.tinhTrang,
      })),
    };
  },

  async doiNgonNgu() {
    await cho(100);
  },

  // ---------------- Phiên, đơn (phần Người A) ----------------
  async layTrangThaiPhien(ban) {
    await cho(150);
    const b = BAN[ban];
    if (!b) throw loi(404, 'KHONG_TIM_THAY');
    const tt = docTrangThai();
    return b.maPhien && tt.banDaVao[ban] === b.maPhien
      ? { daVaoBan: true, maPhien: b.maPhien, tenBan: b.tenBan, trangThaiPhien: tt.trangThaiPhien[ban] || 'DangPhucVu' }
      : { daVaoBan: false, tenBan: b.tenBan };
  },

  async vaoBan(ban, maTruyCap) {
    await cho();
    const tt = docTrangThai();
    const b = BAN[ban];
    // 1. Đang bị khoá thì từ chối luôn, kể cả nhập đúng mã (A6). PA3 6.1: khoá dùng 429.
    if (tt.khoaDen && Date.now() < tt.khoaDen) {
      throw loi(429, 'DANG_BI_KHOA', { khoaDen: new Date(tt.khoaDen).toISOString() });
    }
    if (tt.khoaDen) {
      tt.khoaDen = null;
      tt.soLanSai = 0;
    }
    // 2. Bàn chưa mở thì không có mã nào đúng.
    if (!b?.maPhien) throw loi(409, 'BAN_CHUA_MO');
    // 3. Sai mã: tăng bộ đếm, đủ 5 lần thì khoá.
    if (maTruyCap !== b.maTruyCap) {
      tt.soLanSai += 1;
      if (tt.soLanSai >= SO_LAN_SAI_TOI_DA) {
        tt.khoaDen = Date.now() + THOI_GIAN_KHOA_MS;
        ghiTrangThai(tt);
        throw loi(429, 'DANG_BI_KHOA', { khoaDen: new Date(tt.khoaDen).toISOString() });
      }
      ghiTrangThai(tt);
      throw loi(401, 'SAI_MA', { soLanConLai: SO_LAN_SAI_TOI_DA - tt.soLanSai });
    }
    // 4. Đúng mã: nhớ thiết bị đã vào phiên này, đặt lại bộ đếm sai.
    tt.soLanSai = 0;
    tt.banDaVao[ban] = b.maPhien;
    tt.daTungVao[b.maBan] = true;
    ghiTrangThai(tt);
    return { maPhien: b.maPhien, tenBan: b.tenBan };
  },

  async guiDon(maYeuCau, dsMon, ban) {
    await cho(600);
    const tt = docTrangThai();
    batBuocTrongPhien(tt, ban);
    // Chống gửi trùng (B5): cùng maYeuCau thì trả lại đúng đơn cũ.
    if (tt.donDaGui[maYeuCau]) return { maDon: tt.donDaGui[maYeuCau] };
    if (tt.trangThaiPhien[ban] === 'DaChot') throw loi(403, 'PHIEN_DA_CHOT');
    if (dsMon.length === 0 || dsMon.some((m) => m.soLuong < 1 || m.ghiChu.length > 200)) {
      throw loi(400, 'VALIDATION_ERROR');
    }
    if (dsMon.reduce((s, m) => s + m.soLuong, 0) > 20) throw loi(422, 'QUA_20_MON');

    const khongCon = dsMon.filter((m) => timMon(m.maMon)?.tinhTrang !== 'Con').map((m) => m.maMon);
    if (khongCon.length) throw loi(422, 'MON_KHONG_CON', { maMon: khongCon });

    const giaMoi = dsMon
      .filter((m) => timMon(m.maMon)!.gia !== m.giaKhachThay)
      .map((m) => ({ maMon: m.maMon, gia: timMon(m.maMon)!.gia }));
    if (giaMoi.length) throw loi(409, 'GIA_DOI', { giaMoi });

    tt.soDon += 1;
    tt.donDaGui[maYeuCau] = tt.soDon;
    const don: DonDaGui = {
      maDon: tt.soDon,
      thoiGianGui: Date.now(),
      mon: dsMon.map((m) => ({
        maMtd: ++tt.soMtd,
        maMon: m.maMon,
        soLuong: m.soLuong,
        donGiaLucDat: timMon(m.maMon)!.gia, // MON_TRONG_DON.don_gia_luc_dat
        ghiChu: m.ghiChu,
        huy: null,
      })),
    };
    tt.don[ban] = [...(tt.don[ban] || []), don];
    ghiTrangThai(tt);
    phat('don:moi', { ban, maDon: don.maDon });
    return { maDon: don.maDon };
  },

  async layDonCuaBan(ban, ngonNgu) {
    await cho(250);
    const tt = docTrangThai();
    batBuocTrongPhien(tt, ban);
    const trangThaiPhien = tt.trangThaiPhien[ban] || 'DangPhucVu';
    return {
      tenBan: BAN[ban].tenBan,
      trangThaiPhien,
      maHoaDon: trangThaiPhien === 'DaChot' ? (hoaDonDangCho(tt, ban)?.maHoaDon ?? null) : null,
      don: (tt.don[ban] || []).map((d) => ({
        maDon: d.maDon,
        thoiGianGui: new Date(d.thoiGianGui).toISOString(),
        mon: d.mon.map((m) => {
          const mon = timMon(m.maMon)!;
          return {
            maMtd: m.maMtd,
            maMon: m.maMon,
            ten: chu(mon.tenVi, mon.tenEn, ngonNgu),
            soLuong: m.soLuong,
            donGiaLucDat: m.donGiaLucDat,
            ghiChu: m.ghiChu,
            trangThai: trangThaiMon(m, d.thoiGianGui),
            lyDoHuy: m.huy?.lyDo ?? null,
          };
        }),
      })),
    };
  },

  async chotDon(ban) {
    await cho(400);
    const tt = docTrangThai();
    batBuocTrongPhien(tt, ban);
    // Bấm Chốt hai lần (hoặc hai người cùng bàn cùng bấm) → trả lại hoá đơn đang có.
    const dangCo = hoaDonDangCho(tt, ban);
    if (tt.trangThaiPhien[ban] === 'DaChot' && dangCo) return dangCo;
    const tongTien = (tt.don[ban] || [])
      .flatMap((d) => d.mon)
      .filter((m) => !m.huy)
      .reduce((s, m) => s + m.donGiaLucDat * m.soLuong, 0);
    if (tongTien === 0) throw loi(409, 'CHUA_CO_MON');
    tt.soHoaDon += 1;
    const hd: HoaDon = {
      maHoaDon: tt.soHoaDon,
      maBan: BAN[ban].maBan,
      tongTien,
      hinhThucKhachChon: null,
      hinhThucTt: null,
      trangThai: 'ChoThanhToan',
      daBaoDaChuyenKhoan: false,
      // Sao chép tài khoản lúc chốt (D4): quản lý đổi tài khoản sau đó không ảnh hưởng hoá đơn này.
      snapshotNganHang: TAI_KHOAN_NHAN_TIEN.nganHang,
      snapshotSoTaiKhoan: TAI_KHOAN_NHAN_TIEN.soTaiKhoan,
      snapshotTenChu: TAI_KHOAN_NHAN_TIEN.tenChuTaiKhoan,
    };
    tt.hoaDon[hd.maHoaDon] = hd;
    tt.trangThaiPhien[ban] = 'DaChot';
    ghiTrangThai(tt);
    return hd;
  },

  // ---------------- Hoá đơn (phần Người A) ----------------
  async layHoaDon(maHoaDon) {
    await cho(200);
    return layHoaDonCo(docTrangThai(), maHoaDon, true);
  },

  async chonHinhThuc(maHoaDon, hinhThuc: HinhThucTt) {
    await cho(200);
    const tt = docTrangThai();
    const hd = layHoaDonCo(tt, maHoaDon);
    if (hd.trangThai !== 'ChoThanhToan') throw loi(409, 'HOA_DON_KHONG_HOP_LE');
    hd.hinhThucKhachChon = hinhThuc;
    hd.hinhThucTt = hinhThuc;
    ghiTrangThai(tt);
    return hd;
  },

  async baoDaChuyenKhoan(maHoaDon) {
    await cho(300);
    const tt = docTrangThai();
    const hd = layHoaDonCo(tt, maHoaDon);
    if (hd.trangThai !== 'ChoThanhToan' || hd.hinhThucTt !== 'ChuyenKhoan') throw loi(409, 'HOA_DON_KHONG_HOP_LE');
    hd.daBaoDaChuyenKhoan = true;
    ghiTrangThai(tt);
    return hd;
  },

  // ---------------- AI (giống server/src/modules/ai nhưng đơn giản hơn) ----------------
  async goiYMon({ theVi, cheDoAn, nganSach, ghiChu, ngonNgu }) {
    await cho(800);
    if (!theVi.length && !cheDoAn && !nganSach && !ghiChu.trim()) throw loi(400, 'CHUA_CHON_TIEU_CHI');
    const tt = docTrangThai();
    const coBan = goiYCoBan(theVi, cheDoAn, nganSach);
    const duPhong = () => coBan.map(({ m, trung }) => ({ maMon: m.maMon, lyDo: '', theViTrung: trung }));
    const conLai = dungLuotAi(tt, () => ({ goiY: duPhong(), duPhong: true }));
    ghiTrangThai(tt);
    if (tt.aiLoi) return { goiY: duPhong(), duPhong: true, soLuotConLai: conLai };
    const lyDo = ngonNgu === 'en' ? '(mock AI) A good match for your taste' : '(AI giả) Hợp với khẩu vị bạn chọn';
    return { goiY: coBan.map(({ m }) => ({ maMon: m.maMon, lyDo })), duPhong: false, soLuotConLai: conLai };
  },

  async hoiDap(maMon, cauHoi, ngonNgu) {
    await cho(800);
    const mon = timMon(maMon);
    if (!mon) throw loi(404, 'KHONG_TIM_THAY_MON');
    const tt = docTrangThai();
    const en = ngonNgu === 'en';
    if (TU_DI_UNG.some((tu) => cauHoi.normalize('NFC').toLowerCase().includes(tu))) {
      return {
        traLoi: en
          ? 'For allergy questions, please ask our staff directly so they can confirm the exact ingredients.'
          : 'Với câu hỏi về dị ứng, bạn vui lòng hỏi trực tiếp nhân viên để được xác nhận chính xác thành phần món.',
        loai: 'di-ung',
        soLuotConLai: soLuotConLai(tt),
      };
    }
    const conLai = dungLuotAi(tt, () => ({ traLoi: thongTinCoSan(mon, ngonNgu), loai: 'het-luot' }));
    ghiTrangThai(tt);
    if (tt.aiLoi) return { traLoi: thongTinCoSan(mon, ngonNgu), loai: 'du-phong', soLuotConLai: conLai };
    const ten = chu(mon.tenVi, mon.tenEn, ngonNgu);
    const nguyenLieu = chu(mon.nguyenLieuVi, mon.nguyenLieuEn, ngonNgu).toLowerCase();
    return {
      traLoi: en
        ? `(mock AI) About "${ten}": spice level ${mon.mucCay}/3, made with ${nguyenLieu}.`
        : `(AI giả) Món "${ten}": mức cay ${mon.mucCay}/3, làm từ ${nguyenLieu}.`,
      loai: 'ai',
      soLuotConLai: conLai,
    };
  },

  async layLuotAi() {
    await cho(100);
    return { soLuotConLai: soLuotConLai(docTrangThai()) };
  },
};

/**
 * Công cụ thử nghiệm trong Console (chỉ gắn khi dùng mock):
 *   __mock.doiGia(101, 60000)          đổi giá Phở → gửi đơn để thấy lỗi GIA_DOI
 *   __mock.hetMon(301)                 báo hết Trà đào → thấy lỗi MON_KHONG_CON
 *   __mock.huyMon(1, 'Hết nguyên liệu') bếp huỷ món có maMtd = 1
 *   __mock.xacNhanThanhToan()          thu ngân xác nhận (bàn 3) → M07 hiện lời cảm ơn
 *   __mock.moLaiPhien()                thu ngân mở lại phiên → hoá đơn cũ bị huỷ
 *   __mock.thuHoiPhien()               thu ngân cấp mã mới → phải nhập lại mã
 *   __mock.aiLoi(true)                 giả AI hỏng → gợi ý dự phòng
 *   __mock.hetLuotAi()                 dùng hết 20 lượt → gợi ý cơ bản / mô tả có sẵn
 *   __mock.xoaTrangThai()              quên hết, về như lần đầu
 */
export function ganCongCuMock() {
  const sua = <T,>(viec: (tt: TrangThaiMock) => T) => {
    const tt = docTrangThai();
    const kq = viec(tt);
    ghiTrangThai(tt);
    return kq;
  };
  (window as unknown as { __mock: Record<string, unknown> }).__mock = {
    doiGia(maMon: number, gia: number) {
      timMon(maMon)!.gia = gia;
      return `Đã đổi giá món ${maMon} thành ${gia}. Gửi đơn để thấy lỗi GIA_DOI.`;
    },
    hetMon(maMon: number) {
      timMon(maMon)!.tinhTrang = 'Het';
      phat('mon:het', { maMon, tinhTrang: 'Het' });
      return `Món ${maMon} đã Hết. Gửi đơn có món này để thấy lỗi MON_KHONG_CON.`;
    },
    huyMon: (maMtd: number, lyDo = 'Hết nguyên liệu', ban = '3') =>
      sua((tt) => {
        const mon = (tt.don[ban] || []).flatMap((d) => d.mon).find((m) => m.maMtd === maMtd);
        if (!mon) return `Không có món ${maMtd} ở bàn ${ban}`;
        mon.huy = { lyDo };
        setTimeout(() => phat('mon:doi_trang_thai', { ban, maMtd, trangThai: 'Huy', lyDoHuy: lyDo }));
        return `Đã huỷ món ${maMtd}: ${lyDo}`;
      }),
    // PA3 6.4: xác nhận → hoá đơn Đã thanh toán, đóng phiên; phát hoa_don:cap_nhat TRƯỚC rồi phien:thu_hoi.
    xacNhanThanhToan: (ban = '3') =>
      sua((tt) => {
        const hd = hoaDonDangCho(tt, ban);
        if (!hd) return 'Bàn chưa chốt đơn';
        hd.trangThai = 'DaThanhToan';
        delete tt.banDaVao[ban];
        tt.don[ban] = [];
        delete tt.trangThaiPhien[ban];
        setTimeout(() => {
          phat('hoa_don:cap_nhat', { ban, maHoaDon: hd.maHoaDon, trangThai: 'DaThanhToan' });
          phat('phien:thu_hoi', { ban });
        });
        return 'Thu ngân đã xác nhận thanh toán, phiên đã đóng';
      }),
    moLaiPhien: (ban = '3') =>
      sua((tt) => {
        const hd = hoaDonDangCho(tt, ban);
        if (!hd) return 'Bàn chưa chốt đơn';
        hd.trangThai = 'DaHuy';
        tt.trangThaiPhien[ban] = 'DangPhucVu';
        setTimeout(() => phat('hoa_don:cap_nhat', { ban, maHoaDon: hd.maHoaDon, trangThai: 'DaHuy' }));
        return 'Đã mở lại phiên, hoá đơn cũ chuyển Đã huỷ';
      }),
    thuHoiPhien: (ban = '3') =>
      sua((tt) => {
        delete tt.banDaVao[ban];
        setTimeout(() => phat('phien:thu_hoi', { ban }));
        return 'Đã thu hồi quyền của thiết bị này. Khách phải nhập mã mới.';
      }),
    aiLoi: (bat = true) =>
      sua((tt) => {
        tt.aiLoi = bat;
        return bat ? 'AI giả đang HỎNG → gợi ý dự phòng' : 'AI giả hoạt động lại';
      }),
    hetLuotAi: () =>
      sua((tt) => {
        tt.luotAi = Array(LUOT_AI_TOI_DA).fill(Date.now());
        return 'Đã dùng hết 20 lượt AI';
      }),
    xoaTrangThai() {
      localStorage.removeItem(KHOA_LUU);
      return 'Đã xoá trạng thái thiết bị giả. Tải lại trang.';
    },
  };
}
