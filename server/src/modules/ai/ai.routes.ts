import { Router, type Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../config/env';
import { kiemTraOrigin } from '../../middlewares/kiem-tra-origin';
import { ganThietBi } from '../../middlewares/thiet-bi';
import { asyncHandler } from '../../utils/async-handler';
import { AppError } from '../../utils/errors';
import { logger } from '../../utils/logger';
import { taoKhoMenu } from '../menu/menu.repository';
import { taoDichVuMenu, type DichVuMenu } from '../menu/menu.service';
import { laDangHien } from '../menu/menu.types';
import { ngonNguCua, soDoNgonNgu, type NgonNgu } from '../thiet-bi/ngon-ngu';
import type { KhoThietBi } from '../thiet-bi/thiet-bi.repository';
import { LoiAI, type GoiY, type NhaCungCapAI, type YeuCauGoiY } from './ai.types';
import { taoGioiHanLuot, type GioiHanLuot } from './gioi-han-luot';
import { coTieuChi, goiYDuPhong, goiYMon } from './goi-y';
import { CAU_HOI_TOI_DA, laCauHoiDiUng, thongTinCoSan, traLoiCauHoi } from './hoi-dap';
import { taoKhoLuotAi } from './luot-ai.repository';
import { chonNhaCungCap } from './nha-cung-cap';

/**
 * Module của Người B: Trợ lý AI (B-08 … B-11; PA3 6.2). Tên trường snake_case, thẻ vị viết như CSDL.
 *
 *   POST /api/ai/goi-y   { khau_vi[], che_do_an, ngan_sach, ghi_chu, lang }        (M04, U006)
 *        → { goi_y: [{ ma_mon, ly_do, the_vi_trung? }], du_phong, so_luot_con_lai, luu_y_di_ung }
 *   POST /api/ai/hoi-dap { ma_mon, cau_hoi, lang }                                  (M05, U007)
 *        → { tra_loi, loai: 'ai'|'di-ung'|'du-phong', so_luot_con_lai, luu_y_di_ung }
 *   GET  /api/ai/luot    → { so_luot_con_lai }
 *
 * Hết lượt → 429 { code: 'HET_LUOT_AI', message, details } và details VẪN có nội dung dùng được,
 * không gọi AI:
 *   - goi-y:   details.goi_y = gợi ý cơ bản theo bộ lọc (U006 1a), details.du_phong = true
 *   - hoi-dap: details.tra_loi = mô tả và nguyên liệu có sẵn của món (U007 1a), details.loai = 'het-luot'
 *
 * Thứ tự xử lý: kiểm tra Origin → gắn thiết bị → chặn spam (10 yêu cầu/phút/IP)
 *               → kiểm tra dữ liệu (zod) → trừ lượt (F9) → gọi AI (có hạn giờ) → lọc lại.
 */
export const LUU_Y_DI_UNG: Record<NgonNgu, string> = {
  vi: 'Nội dung từ AI không thay thế thông tin dị ứng. Nếu bạn bị dị ứng, hãy hỏi nhân viên.',
  en: 'AI content does not replace allergy information. If you have allergies, please ask our staff.',
};

const soDoGoiY = z.object({
  khau_vi: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  che_do_an: z.string().trim().max(50).nullish(),
  ngan_sach: z.number().int().positive().max(100_000_000).nullish(), // tối đa MỖI MÓN (F1)
  ghi_chu: z.string().max(200).default(''),
  lang: soDoNgonNgu.optional(),
});

const soDoHoiDap = z.object({
  ma_mon: z.number().int().positive(),
  cau_hoi: z.string().trim().min(1).max(CAU_HOI_TOI_DA),
  lang: soDoNgonNgu.optional(),
});

/** Gợi ý trong code → JSON gửi khách. */
const goiYRaApi = (ds: GoiY[]) =>
  ds.map((g) => ({ ma_mon: g.maMon, ly_do: g.lyDo, ...(g.theViTrung && { the_vi_trung: g.theViTrung }) }));

/** Chỉ ghi LOẠI lỗi của AI, không bao giờ ghi nội dung khách nhập (N10). */
const ghiLog = (loi: unknown) => {
  const l = loi as { ma?: string; name?: string; status?: number };
  logger.warn({ ma: loi instanceof LoiAI ? loi.ma : l?.ma, ten: l?.name, status: l?.status }, 'AI lỗi, dùng dự phòng');
};

export interface PhuThuocAi {
  dichVuMenu: DichVuMenu;
  nhaCungCap: NhaCungCapAI;
  gioiHanLuot: GioiHanLuot;
  thoiGianChoMs: number;
  khoThietBi?: KhoThietBi;
  nguonChoPhep?: string[];
  spamMoiPhut?: number;
}

export function taoRouterAi(p: PhuThuocAi) {
  const r = Router();
  r.use(kiemTraOrigin(p.nguonChoPhep));
  r.use(ganThietBi(p.khoThietBi));
  // Lớp chống spam ngắn hạn theo IP, độc lập với 20 lượt/24 giờ.
  r.use(
    rateLimit({
      windowMs: 60_000,
      limit: p.spamMoiPhut ?? 10,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_req, res) =>
        res.status(429).json({ code: 'GUI_QUA_NHANH', message: 'Bạn gửi quá nhanh, vui lòng thử lại sau ít phút.' }),
    }),
  );

  /** Trừ lượt; hết lượt thì gắn thêm nội dung dự phòng vào details để khách vẫn có thứ để xem. */
  async function truLuot(req: Request, noiDungKhiHet: () => Record<string, unknown>) {
    try {
      return await p.gioiHanLuot.dungLuot(req.deviceToken!, req.ip ?? 'khong-ro');
    } catch (loi) {
      if (loi instanceof AppError && loi.code === 'HET_LUOT_AI') {
        throw new AppError(429, loi.code, loi.message, { ...loi.details, ...noiDungKhiHet() });
      }
      throw loi;
    }
  }

  r.get(
    '/luot',
    asyncHandler(async (req, res) => {
      res.json({ so_luot_con_lai: await p.gioiHanLuot.conLai(req.deviceToken!) });
    }),
  );

  r.post(
    '/goi-y',
    asyncHandler(async (req, res) => {
      const d = soDoGoiY.parse(req.body);
      const ngonNgu = ngonNguCua(req, d.lang);
      const yc: YeuCauGoiY = { theVi: d.khau_vi, cheDoAn: d.che_do_an, nganSach: d.ngan_sach, ghiChu: d.ghi_chu, ngonNgu };
      if (!coTieuChi(yc)) {
        // U006 2a: chưa chọn tiêu chí nào → báo lỗi, KHÔNG trừ lượt.
        throw new AppError(400, 'CHUA_CHON_TIEU_CHI', 'Vui lòng chọn ít nhất một tiêu chí.');
      }
      const dsMon = await p.dichVuMenu.layTatCaMon();
      const luuY = LUU_Y_DI_UNG[ngonNgu];
      const soLuotConLai = await truLuot(req, () => ({
        goi_y: goiYRaApi(goiYDuPhong(dsMon, yc)),
        du_phong: true,
        luu_y_di_ung: luuY,
      }));
      const kq = await goiYMon(yc, { dsMon, goiAI: p.nhaCungCap.goiYMon, thoiGianChoMs: p.thoiGianChoMs, ghiLog });
      res.json({ goi_y: goiYRaApi(kq.goiY), du_phong: kq.duPhong, so_luot_con_lai: soLuotConLai, luu_y_di_ung: luuY });
    }),
  );

  r.post(
    '/hoi-dap',
    asyncHandler(async (req, res) => {
      const { ma_mon: maMon, cau_hoi: cauHoi, lang } = soDoHoiDap.parse(req.body);
      const ngonNgu = ngonNguCua(req, lang);
      // Chỉ hỏi được về món đang Hiện trên thực đơn (món Hết vẫn hỏi được).
      const mon = (await p.dichVuMenu.layTatCaMon()).find((m) => m.maMon === maMon && laDangHien(m));
      if (!mon) throw new AppError(404, 'KHONG_TIM_THAY_MON', 'Món không có trong thực đơn.');

      const luuY = LUU_Y_DI_UNG[ngonNgu];
      // Câu hỏi dị ứng trả lời cố định, không gọi AI → không trừ lượt.
      const soLuotConLai = laCauHoiDiUng(cauHoi)
        ? await p.gioiHanLuot.conLai(req.deviceToken!)
        : await truLuot(req, () => ({ tra_loi: thongTinCoSan(mon, ngonNgu), loai: 'het-luot', luu_y_di_ung: luuY }));
      const kq = await traLoiCauHoi(cauHoi, mon, ngonNgu, {
        hoiAI: p.nhaCungCap.hoiDap,
        thoiGianChoMs: p.thoiGianChoMs,
        ghiLog,
      });
      res.json({ tra_loi: kq.traLoi, loai: kq.loai, so_luot_con_lai: soLuotConLai, luu_y_di_ung: luuY });
    }),
  );

  return r;
}

// --- Bản chạy thật: dùng CSDL qua knex và cấu hình trong .env ---
export const khoLuotAi = taoKhoLuotAi();
export const gioiHanLuotAi = taoGioiHanLuot({
  khoLuot: khoLuotAi,
  toiDaThietBi: env.AI_RATE_LIMIT_PER_24H,
  toiDaIp: env.AI_LUOT_MOI_IP,
});

export const aiRouter = taoRouterAi({
  dichVuMenu: taoDichVuMenu(taoKhoMenu()),
  nhaCungCap: chonNhaCungCap(),
  gioiHanLuot: gioiHanLuotAi,
  thoiGianChoMs: env.AI_TIMEOUT_MS,
});

/** Dọn lượt AI cũ hơn 24 giờ (bảng LUOT_HOI_AI và bộ đếm IP trong RAM). index.ts gọi mỗi giờ. */
export async function donDepLuotAi() {
  gioiHanLuotAi.donDep();
  await khoLuotAi.donDep();
}
