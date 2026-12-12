/**
 * Test Phần B — API phía khách với PostgreSQL thật (B-01, B-02, B-08 … B-11).
 * Mỗi test xoá sạch bảng rồi thêm dữ liệu riêng, giống tests/part-c.test.ts.
 */
import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { closeDb, getDb } from '../src/db/knex';
import { errorHandler } from '../src/middlewares/error';
import { taoRouterAi } from '../src/modules/ai/ai.routes';
import { taoGioiHanLuot } from '../src/modules/ai/gioi-han-luot';
import { taoKhoLuotAi } from '../src/modules/ai/luot-ai.repository';
import { taoNhaCungCapGia, type CheDoAiGia } from '../src/modules/ai/nha-cung-cap.gia';
import { taoKhoMenu } from '../src/modules/menu/menu.repository';
import { taoDichVuMenu } from '../src/modules/menu/menu.service';

const ORIGIN = env.CLIENT_URL;
const QR_BAN_01 = 'a1b2c3d4e5f60718';
const QR_BAN_NGUNG = 'ffff000011112222';
const ma: Record<string, number> = {}; // tên món → ma_mon

async function datLaiCsdl() {
  const db = getDb();
  await db.raw(`TRUNCATE TABLE luot_hoi_ai, hoa_don, mon_trong_don, don, phien_token, phien, thiet_bi,
    tai_khoan_nhan_tien, phien_dang_nhap, tai_khoan_nhan_vien, mon_the_vi, mon, the_vi, danh_muc, ban
    RESTART IDENTITY CASCADE;`);

  const theVi = await db('the_vi')
    .insert([
      { ma_code: 'Cay', nhan_viet: 'Cay', nhan_anh: 'Spicy' },
      { ma_code: 'Ngọt', nhan_viet: 'Ngọt', nhan_anh: 'Sweet' },
      { ma_code: 'Chua', nhan_viet: 'Chua', nhan_anh: 'Sour' },
    ])
    .returning('*');
  const maTheVi = Object.fromEntries(theVi.map((t) => [t.ma_code, t.ma_the_vi]));
  const [dm] = await db('danh_muc').insert({ ten_viet: 'Món chính', ten_anh: 'Main Dishes' }).returning('*');

  const dsMon = [
    { ten_viet: 'Bún bò Huế', ten_anh: 'Hue Beef Noodle Soup', gia: 45000, muc_cay: 2, the: ['Cay'],
      mo_ta_viet: 'Nước dùng đậm đà', nguyen_lieu_viet: 'bún, bò, sả' },
    { ten_viet: 'Chè đậu', ten_anh: null, gia: 25000, muc_cay: 0, che_do_an: 'Ăn chay', the: ['Ngọt'] },
    { ten_viet: 'Trà đào', ten_anh: 'Peach Tea', gia: 30000, muc_cay: 0, tinh_trang: 'Hết', the: ['Ngọt', 'Chua'] },
    { ten_viet: 'Bánh flan', ten_anh: 'Flan', gia: 20000, muc_cay: 0, hien_thi: 'Ẩn', the: ['Ngọt'] },
    { ten_viet: 'Cà phê sữa', ten_anh: 'Milk Coffee', gia: 35000, muc_cay: 0, the: ['Ngọt'] },
  ];
  for (const { the, ...m } of dsMon) {
    const [dong] = await db('mon')
      .insert({ tinh_trang: 'Còn', hien_thi: 'Hiện', ...m, ma_danh_muc: dm.ma_danh_muc })
      .returning('ma_mon');
    ma[m.ten_viet] = dong.ma_mon;
    await db('mon_the_vi').insert(the.map((t) => ({ ma_mon: dong.ma_mon, ma_the_vi: maTheVi[t] })));
  }

  await db('ban').insert([
    { ten_ban: 'Bàn 01', khu_vuc: 'Khu A', trang_thai: 'Trống', ma_qr: QR_BAN_01 },
    { ten_ban: 'Bàn 02', khu_vuc: 'Khu A', trang_thai: 'Ngừng sử dụng', ma_qr: QR_BAN_NGUNG },
  ]);
}

/** App nhỏ chỉ có router AI, để chỉnh được giới hạn lượt / chế độ AI giả cho từng test. */
function appAi(p: { cheDo?: CheDoAiGia; toiDa?: number; toiDaIp?: number; spam?: number; thoiGianChoMs?: number } = {}) {
  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use(
    '/api/ai',
    taoRouterAi({
      dichVuMenu: taoDichVuMenu(taoKhoMenu()),
      nhaCungCap: taoNhaCungCapGia({ cheDo: p.cheDo, doTre: 0, thoiGianCham: 5_000 }),
      gioiHanLuot: taoGioiHanLuot({ khoLuot: taoKhoLuotAi(), toiDaThietBi: p.toiDa ?? 3, toiDaIp: p.toiDaIp ?? 100 }),
      thoiGianChoMs: p.thoiGianChoMs ?? 1_000,
      spamMoiPhut: p.spam ?? 100,
    }),
  );
  app.use(errorHandler);
  return app;
}

const demLuot = async () => Number((await getDb()('luot_hoi_ai').count({ n: '*' }).first())?.n);

beforeEach(datLaiCsdl);
afterAll(closeDb);

describe('B-01: cookie device_token', () => {
  const app = createApp();

  it('lần đầu cấp cookie HttpOnly + SameSite=Lax và lưu THIET_BI; lần sau không cấp lại', async () => {
    const tacTu = request.agent(app);
    const r1 = await tacTu.get('/api/menu');
    const cookie = String(r1.headers['set-cookie']);
    expect(cookie).toMatch(/device_token=[a-f0-9]{64};/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(await getDb()('thiet_bi').count({ n: '*' }).first()).toMatchObject({ n: '1' });

    const r2 = await tacTu.get('/api/menu');
    expect(r2.headers['set-cookie']).toBeUndefined();
  });

  it('cookie giả hoặc không có trong CSDL → cấp token mới', async () => {
    const r = await request(app).get('/api/menu').set('Cookie', `device_token=${'a'.repeat(64)}`);
    expect(String(r.headers['set-cookie'])).toMatch(/device_token=/);
    expect(String(r.headers['set-cookie'])).not.toContain('a'.repeat(64));
  });
});

describe('B-02: GET /api/menu và PUT /api/thiet-bi/ngon-ngu', () => {
  const app = createApp();

  it('ẩn món "Ẩn", vẫn gửi món "Hết"; tên trường snake_case, thẻ vị như CSDL', async () => {
    const r = await request(app).get('/api/menu?lang=vi');
    expect(r.status).toBe(200);
    expect(r.body.danh_muc).toEqual([{ ma_danh_muc: 1, ten: 'Món chính' }]);
    const ten = r.body.mon.map((m: { ten: string }) => m.ten);
    expect(ten).toEqual(['Bún bò Huế', 'Chè đậu', 'Trà đào', 'Cà phê sữa']);
    expect(r.body.mon[0]).toEqual({
      ma_mon: ma['Bún bò Huế'], ten: 'Bún bò Huế', mo_ta: 'Nước dùng đậm đà', nguyen_lieu: 'bún, bò, sả',
      hinh_anh: null, gia: 45000, ma_danh_muc: 1, the_vi: ['Cay'], muc_cay: 2, che_do_an: null, tinh_trang: 'Còn',
    });
    expect(r.body.mon[2]).toMatchObject({ tinh_trang: 'Hết', the_vi: ['Ngọt', 'Chua'] });
  });

  it('lang=en dùng tên tiếng Anh, món chưa dịch thì giữ tiếng Việt (N8)', async () => {
    const r = await request(app).get('/api/menu?lang=en');
    expect(r.body.danh_muc[0].ten).toBe('Main Dishes');
    expect(r.body.mon.map((m: { ten: string }) => m.ten)).toEqual(['Hue Beef Noodle Soup', 'Chè đậu', 'Peach Tea', 'Milk Coffee']);
  });

  it('ban nhận ma_qr hoặc ma_ban; bàn không có / Ngừng sử dụng → 404 BAN_KHONG_HOP_LE', async () => {
    expect((await request(app).get(`/api/menu?ban=${QR_BAN_01}`)).status).toBe(200);
    expect((await request(app).get('/api/menu?ban=1')).status).toBe(200);
    for (const ban of [QR_BAN_NGUNG, '2', 'khongtontai', '999']) {
      const r = await request(app).get(`/api/menu?ban=${ban}`);
      expect(r.status).toBe(404);
      expect(r.body.code).toBe('BAN_KHONG_HOP_LE');
    }
  });

  it('lang sai → 400 VALIDATION_ERROR', async () => {
    const r = await request(app).get('/api/menu?lang=fr');
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('VALIDATION_ERROR');
  });

  it('lưu ngôn ngữ theo thiết bị; GET không có lang dùng giá trị đã lưu', async () => {
    const tacTu = request.agent(app);
    await tacTu.get('/api/menu');
    const r = await tacTu.put('/api/thiet-bi/ngon-ngu').set('Origin', ORIGIN).send({ ngon_ngu: 'en' });
    expect(r.status).toBe(204);
    expect((await getDb()('thiet_bi').first()).ngon_ngu).toBe('en');
    expect((await tacTu.get('/api/menu')).body.danh_muc[0].ten).toBe('Main Dishes');
  });

  it('PUT thiếu Origin hoặc Origin lạ → 403 SAI_NGUON; ngôn ngữ ngoài vi/en → 400', async () => {
    expect((await request(app).put('/api/thiet-bi/ngon-ngu').send({ ngon_ngu: 'en' })).body.code).toBe('SAI_NGUON');
    const la = await request(app).put('/api/thiet-bi/ngon-ngu').set('Origin', 'https://trang-la.example').send({ ngon_ngu: 'en' });
    expect(la.status).toBe(403);
    const sai = await request(app).put('/api/thiet-bi/ngon-ngu').set('Origin', ORIGIN).send({ ngon_ngu: 'fr' });
    expect(sai.status).toBe(400);
  });
});

describe('B-08 … B-11: AI gợi ý món', () => {
  it('chưa chọn tiêu chí → 400 CHUA_CHON_TIEU_CHI, không trừ lượt', async () => {
    const r = await request(appAi()).post('/api/ai/goi-y').set('Origin', ORIGIN).send({ ghi_chu: '  ' });
    expect(r.status).toBe(400);
    expect(r.body.code).toBe('CHUA_CHON_TIEU_CHI');
    expect(await demLuot()).toBe(0);
  });

  it('AI giả lẫn món bịa và món Hết → server chỉ trả món còn bán, trừ 1 lượt', async () => {
    const r = await request(appAi()).post('/api/ai/goi-y').set('Origin', ORIGIN).send({ khau_vi: ['Ngọt'] });
    expect(r.status).toBe(200);
    expect(r.body.du_phong).toBe(false);
    expect(r.body.goi_y.map((g: { ma_mon: number }) => g.ma_mon)).toEqual([ma['Chè đậu'], ma['Cà phê sữa']]);
    expect(r.body.so_luot_con_lai).toBe(2);
    expect(r.body.luu_y_di_ung).toMatch(/dị ứng/);
    expect(await demLuot()).toBe(1);
  });

  it('ngân sách tối đa mỗi món + chế độ ăn, trả lời tiếng Anh', async () => {
    const r = await request(appAi())
      .post('/api/ai/goi-y')
      .set('Origin', ORIGIN)
      .send({ khau_vi: ['Ngọt'], ngan_sach: 30000, che_do_an: 'Ăn chay', lang: 'en' });
    expect(r.body.goi_y).toEqual([{ ma_mon: ma['Chè đậu'], ly_do: expect.stringContaining('fake AI') }]);
  });

  it.each(['loi', 'du-lieu-bay', 'cham'] as const)('AI chế độ %s → gợi ý dự phòng kèm thẻ vị trùng', async (cheDo) => {
    const r = await request(appAi({ cheDo, thoiGianChoMs: 100 }))
      .post('/api/ai/goi-y')
      .set('Origin', ORIGIN)
      .send({ khau_vi: ['Ngọt'] });
    expect(r.status).toBe(200);
    expect(r.body.du_phong).toBe(true);
    expect(r.body.goi_y[0]).toEqual({ ma_mon: ma['Chè đậu'], ly_do: '', the_vi_trung: ['Ngọt'] });
  });

  it('hết lượt → 429 HET_LUOT_AI, details vẫn có gợi ý dự phòng; GET /luot = 0', async () => {
    const tacTu = request.agent(appAi({ toiDa: 2 }));
    for (let i = 0; i < 2; i++) await tacTu.post('/api/ai/goi-y').set('Origin', ORIGIN).send({ khau_vi: ['Cay'] });
    const r = await tacTu.post('/api/ai/goi-y').set('Origin', ORIGIN).send({ khau_vi: ['Cay'] });
    expect(r.status).toBe(429);
    expect(r.body).toMatchObject({
      code: 'HET_LUOT_AI',
      details: { so_luot_con_lai: 0, du_phong: true, goi_y: [{ ma_mon: ma['Bún bò Huế'], ly_do: '', the_vi_trung: ['Cay'] }] },
    });
    expect((await tacTu.get('/api/ai/luot')).body).toEqual({ so_luot_con_lai: 0 });
    expect(await demLuot()).toBe(2);
  });

  it('gửi quá nhanh → 429 GUI_QUA_NHANH', async () => {
    const app = appAi({ spam: 2 });
    await request(app).get('/api/ai/luot');
    await request(app).get('/api/ai/luot');
    const r = await request(app).get('/api/ai/luot');
    expect(r.status).toBe(429);
    expect(r.body.code).toBe('GUI_QUA_NHANH');
  });

  it('POST thiếu Origin → 403 SAI_NGUON', async () => {
    expect((await request(appAi()).post('/api/ai/goi-y').send({ khau_vi: ['Cay'] })).status).toBe(403);
  });
});

describe('B-08: AI hỏi đáp một món (M05)', () => {
  it('hỏi bình thường → loại ai, trừ lượt', async () => {
    const r = await request(appAi()).post('/api/ai/hoi-dap').set('Origin', ORIGIN)
      .send({ ma_mon: ma['Bún bò Huế'], cau_hoi: 'Món này cay cỡ nào?' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ loai: 'ai', so_luot_con_lai: 2 });
    expect(r.body.tra_loi).toContain('Bún bò Huế');
  });

  it('câu hỏi dị ứng → trả lời cố định, KHÔNG trừ lượt', async () => {
    const r = await request(appAi()).post('/api/ai/hoi-dap').set('Origin', ORIGIN)
      .send({ ma_mon: ma['Bún bò Huế'], cau_hoi: 'Có đậu phộng không?' });
    expect(r.body).toMatchObject({ loai: 'di-ung', so_luot_con_lai: 3 });
    expect(await demLuot()).toBe(0);
  });

  it('món Ẩn hoặc không có → 404 KHONG_TIM_THAY_MON; câu hỏi quá 300 ký tự → 400', async () => {
    const an = await request(appAi()).post('/api/ai/hoi-dap').set('Origin', ORIGIN)
      .send({ ma_mon: ma['Bánh flan'], cau_hoi: 'ngon không' });
    expect(an.status).toBe(404);
    expect(an.body.code).toBe('KHONG_TIM_THAY_MON');
    const dai = await request(appAi()).post('/api/ai/hoi-dap').set('Origin', ORIGIN)
      .send({ ma_mon: ma['Bún bò Huế'], cau_hoi: 'a'.repeat(301) });
    expect(dai.status).toBe(400);
  });

  it('hết lượt → 429, details.tra_loi là thông tin có sẵn của món', async () => {
    const tacTu = request.agent(appAi({ toiDa: 1 }));
    const gui = () => tacTu.post('/api/ai/hoi-dap').set('Origin', ORIGIN)
      .send({ ma_mon: ma['Bún bò Huế'], cau_hoi: 'ngon không' });
    await gui();
    const r = await gui();
    expect(r.status).toBe(429);
    expect(r.body.details).toMatchObject({
      loai: 'het-luot',
      tra_loi: 'Bún bò Huế: Nước dùng đậm đà. Nguyên liệu: bún, bò, sả.',
    });
  });
});

describe('F9: bảng LUOT_HOI_AI', () => {
  it('6 yêu cầu cùng lúc với giới hạn 3 → đúng 3 lượt được ghi (khoá theo thiết bị)', async () => {
    await getDb()('thiet_bi').insert({ device_token: 'tb-song-song' });
    const kho = taoKhoLuotAi();
    const kq = await Promise.all(Array.from({ length: 6 }, () => kho.ghiNeuCon('tb-song-song', 3)));
    expect(kq.filter((x) => x !== null).sort()).toEqual([1, 2, 3]);
    expect(await demLuot()).toBe(3);
  });

  it('lượt cũ hơn 24 giờ không tính và bị donDep xoá', async () => {
    const db = getDb();
    await db('thiet_bi').insert({ device_token: 'tb-cu' });
    await db('luot_hoi_ai').insert([
      { device_token: 'tb-cu', thoi_gian: db.raw("NOW() - INTERVAL '25 hours'") },
      { device_token: 'tb-cu' },
    ]);
    const kho = taoKhoLuotAi();
    expect(await kho.daDung('tb-cu')).toBe(1);
    expect(await kho.donDep()).toBe(1);
    expect(await demLuot()).toBe(1);
  });
});
