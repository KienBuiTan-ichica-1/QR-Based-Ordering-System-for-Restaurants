import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closeDb, getDb } from '../src/db/knex';

const app = createApp();
const DEFAULT_PASSWORD = 'Password@123';

async function resetTestDatabase() {
  const db = getDb();
  await db.raw(`
    TRUNCATE TABLE
      luot_hoi_ai,
      hoa_don,
      mon_trong_don,
      don,
      phien_token,
      phien,
      thiet_bi,
      tai_khoan_nhan_tien,
      phien_dang_nhap,
      tai_khoan_nhan_vien,
      mon_the_vi,
      mon,
      the_vi,
      danh_muc,
      ban
    RESTART IDENTITY CASCADE;
  `);

  const hash = await bcrypt.hash(DEFAULT_PASSWORD, 8);

  await db('the_vi').insert([
    { ma_code: 'Cay', nhan_viet: 'Cay', nhan_anh: 'Spicy' },
    { ma_code: 'Mặn', nhan_viet: 'Mặn', nhan_anh: 'Savory' },
  ]);

  await db('tai_khoan_nhan_vien').insert([
    {
      ten_dang_nhap: 'quanly01',
      mat_khau_bam: hash,
      ho_ten: 'Quản lý 01',
      vai_tro: 'quản lý',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
    {
      ten_dang_nhap: 'thungan01',
      mat_khau_bam: hash,
      ho_ten: 'Thu ngân 01',
      vai_tro: 'thu ngân',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
    {
      ten_dang_nhap: 'bep01',
      mat_khau_bam: hash,
      ho_ten: 'Bếp 01',
      vai_tro: 'bếp',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
  ]);

  const [dm] = await db('danh_muc')
    .insert({ ten_viet: 'Món chính', ten_anh: 'Main Dishes' })
    .returning('*');

  await db('mon').insert({
    ten_viet: 'Bún bò Huế',
    ten_anh: 'Hue Beef Noodle Soup',
    gia: 45000,
    ma_danh_muc: dm.ma_danh_muc,
    muc_cay: 2,
    tinh_trang: 'Còn',
    hien_thi: 'Hiện',
  });

  await db('ban').insert({
    ten_ban: 'Bàn 01',
    khu_vuc: 'Khu A',
    trang_thai: 'Trống',
    ma_qr: 'initialqr0000001',
    da_co_hoa_don: false,
  });
}

async function loginAs(username: string, password = DEFAULT_PASSWORD) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/dang-nhap')
    .send({ ten_dang_nhap: username, mat_khau: password });
  return {
    agent,
    res,
    csrfToken: res.body.csrf_token as string | undefined,
  };
}

describe('Phần C — Xác thực, phân quyền và quản lý (TC-12 → TC-15, TC-17)', () => {
  beforeAll(async () => {
    // Đảm bảo kết nối DB test sẵn sàng
    await getDb().raw('SELECT 1');
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  describe('TC-12 & TC-17: Phân quyền API theo vai trò & Bảo mật cookie/CSRF', () => {
    it('đặt cookie ma_session dạng HttpOnly và chặn thao tác ghi thiếu CSRF token', async () => {
      const { agent, res, csrfToken } = await loginAs('quanly01');
      expect(res.status).toBe(200);
      expect(csrfToken).toBeTruthy();

      const setCookies = res.headers['set-cookie'] as unknown as string[];
      const sessionCookie = setCookies.find((c) => c.startsWith('ma_session='));
      expect(sessionCookie).toContain('HttpOnly');
      expect(sessionCookie).toContain('SameSite=Lax');

      // Gọi POST thiếu header X-CSRF-Token phải bị chặn 403
      const blocked = await agent
        .post('/api/quan-ly/danh-muc')
        .send({ ten_viet: 'Đồ uống' });
      expect(blocked.status).toBe(403);
      expect(blocked.body.code).toBe('CSRF_INVALID');

      // Có X-CSRF-Token thì thành công
      const allowed = await agent
        .post('/api/quan-ly/danh-muc')
        .set('X-CSRF-Token', csrfToken!)
        .send({ ten_viet: 'Đồ uống', ten_anh: 'Drinks' });
      expect(allowed.status).toBe(201);
    });

    it('từ chối truy cập trái vai trò (E7): bếp/thu ngân không gọi được /api/quan-ly, quản lý không gọi được /api/bep và /api/ban', async () => {
      const bep = await loginAs('bep01');
      const thuNgan = await loginAs('thungan01');
      const quanLy = await loginAs('quanly01');

      expect((await bep.agent.get('/api/quan-ly/mon')).status).toBe(403);
      expect((await thuNgan.agent.get('/api/quan-ly/mon')).status).toBe(403);

      // Quản lý không mặc nhiên có quyền bếp hay thu ngân
      expect((await quanLy.agent.get('/api/bep/mon')).status).toBe(403);
      expect((await quanLy.agent.get('/api/ban')).status).toBe(403);

      // Chưa đăng nhập bị từ chối 401
      expect((await request(app).get('/api/quan-ly/mon')).status).toBe(401);
    });

    it('từ chối phiên đăng nhập đã hết hạn quá 8 giờ (E6)', async () => {
      const { agent } = await loginAs('quanly01');
      // Giả lập hết hạn phiên trong DB
      await getDb()('phien_dang_nhap').update({
        thoi_gian_het_han: new Date(Date.now() - 60_000),
      });

      const res = await agent.get('/api/quan-ly/mon');
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('SESSION_EXPIRED');
    });
  });

  describe('TC-13: Quản lý thực đơn, danh mục và bảo toàn lịch sử đơn (E1, E2, E8)', () => {
    it('chặn xoá danh mục còn món (422) và cho xoá danh mục rỗng', async () => {
      const { agent, csrfToken } = await loginAs('quanly01');
      const listRes = await agent.get('/api/quan-ly/danh-muc');
      const existingCatId = listRes.body.items[0].ma_danh_muc as number;

      // Danh mục còn món -> 422
      const delBusy = await agent
        .delete(`/api/quan-ly/danh-muc/${existingCatId}`)
        .set('X-CSRF-Token', csrfToken!);
      expect(delBusy.status).toBe(422);
      expect(delBusy.body.code).toBe('CATEGORY_HAS_DISHES');

      // Tạo danh mục rỗng rồi xoá -> 200
      const created = await agent
        .post('/api/quan-ly/danh-muc')
        .set('X-CSRF-Token', csrfToken!)
        .send({ ten_viet: 'Tráng miệng', ten_anh: 'Desserts' });
      expect(created.status).toBe(201);

      const delEmpty = await agent
        .delete(`/api/quan-ly/danh-muc/${created.body.ma_danh_muc}`)
        .set('X-CSRF-Token', csrfToken!);
      expect(delEmpty.status).toBe(200);
    });

    it('không xoá hẳn món đã từng nằm trong đơn (409) nhưng cho ẩn, và cho xoá món chưa từng đặt', async () => {
      const { agent, csrfToken } = await loginAs('quanly01');
      const db = getDb();

      // Tạo món chưa từng đặt rồi xoá hẳn
      const dm = await db('danh_muc').first();
      const newDish = await agent
        .post('/api/quan-ly/mon')
        .set('X-CSRF-Token', csrfToken!)
        .send({
          ten_viet: 'Món mới chưa đặt',
          gia: 30000,
          ma_danh_muc: dm.ma_danh_muc,
          muc_cay: 1,
          the_vi_ids: [1],
        });
      expect(newDish.status).toBe(201);
      expect(newDish.body.canh_bao).toBeTruthy(); // Thiếu tên tiếng Anh có cảnh báo (U012 5b)

      const delNew = await agent
        .delete(`/api/quan-ly/mon/${newDish.body.ma_mon}`)
        .set('X-CSRF-Token', csrfToken!);
      expect(delNew.status).toBe(200);

      // Tạo dữ liệu đơn giả chứa món #1 (Bún bò Huế)
      await db('thiet_bi').insert({ device_token: 'dev-test-1', ngon_ngu: 'vi' });
      const ban = await db('ban').first();
      const [phien] = await db('phien')
        .insert({ ma_ban: ban.ma_ban, ma_truy_cap: '123456', trang_thai: 'Đang phục vụ' })
        .returning('*');
      const [don] = await db('don')
        .insert({
          ma_phien: phien.ma_phien,
          ma_yeu_cau: 'REQ-TEST-1',
          device_token: 'dev-test-1',
        })
        .returning('*');
      await db('mon_trong_don').insert({
        ma_don: don.ma_don,
        ma_mon: 1,
        so_luong: 1,
        don_gia_luc_dat: 45000,
      });

      // Xoá món đã nằm trong đơn -> 409 gợi ý ẩn
      const delOrdered = await agent
        .delete('/api/quan-ly/mon/1')
        .set('X-CSRF-Token', csrfToken!);
      expect(delOrdered.status).toBe(409);
      expect(delOrdered.body.code).toBe('DISH_IN_ORDER_HISTORY');

      // Chuyển sang Ẩn -> 200
      const hideRes = await agent
        .patch('/api/quan-ly/mon/1/hien-thi')
        .set('X-CSRF-Token', csrfToken!)
        .send({ hien_thi: 'Ẩn' });
      expect(hideRes.status).toBe(200);
      expect(hideRes.body.hien_thi).toBe('Ẩn');
    });
  });

  describe('TC-14: Quản lý bàn, QR và tài khoản nhận tiền (E3, E4)', () => {
    it('chỉ tạo lại QR khi bàn Trống, không xoá bàn đang phục vụ, chuyển Ngừng sử dụng nếu đã có hoá đơn', async () => {
      const { agent, csrfToken } = await loginAs('quanly01');
      const db = getDb();

      // Tạo bàn mới + tải QR PNG + tạo lại QR khi Trống
      const created = await agent
        .post('/api/quan-ly/ban')
        .set('X-CSRF-Token', csrfToken!)
        .send({ ten_ban: 'Bàn 02', khu_vuc: 'Khu A' });
      expect(created.status).toBe(201);
      const oldQr = created.body.ma_qr as string;

      const pngRes = await agent.get(`/api/quan-ly/ban/${created.body.ma_ban}/qr`);
      expect(pngRes.status).toBe(200);
      expect(pngRes.headers['content-type']).toContain('image/png');

      const regenOk = await agent
        .post(`/api/quan-ly/ban/${created.body.ma_ban}/qr`)
        .set('X-CSRF-Token', csrfToken!);
      expect(regenOk.status).toBe(200);
      expect(regenOk.body.ma_qr).not.toBe(oldQr);

      // Chuyển bàn sang Đang phục vụ -> không tạo lại QR, không xoá được
      await db('ban')
        .where('ma_ban', created.body.ma_ban)
        .update({ trang_thai: 'Đang phục vụ' });

      const regenBusy = await agent
        .post(`/api/quan-ly/ban/${created.body.ma_ban}/qr`)
        .set('X-CSRF-Token', csrfToken!);
      expect(regenBusy.status).toBe(409);

      const delBusy = await agent
        .delete(`/api/quan-ly/ban/${created.body.ma_ban}`)
        .set('X-CSRF-Token', csrfToken!);
      expect(delBusy.status).toBe(409);

      // Bàn về Trống nhưng da_co_hoa_don = true -> xoá chuyển sang Ngừng sử dụng
      await db('ban')
        .where('ma_ban', created.body.ma_ban)
        .update({ trang_thai: 'Trống', da_co_hoa_don: true });

      const deactivateRes = await agent
        .delete(`/api/quan-ly/ban/${created.body.ma_ban}`)
        .set('X-CSRF-Token', csrfToken!);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.action).toBe('deactivated');
      expect(deactivateRes.body.ban.trang_thai).toBe('Ngừng sử dụng');
    });

    it('lưu tài khoản nhận tiền hợp lệ và chặn số tài khoản sai định dạng', async () => {
      const { agent, csrfToken } = await loginAs('quanly01');

      const bad = await agent
        .put('/api/quan-ly/tai-khoan-nhan-tien')
        .set('X-CSRF-Token', csrfToken!)
        .send({
          ngan_hang: '970436 - Vietcombank',
          so_tai_khoan: 'ABC-123',
          ten_chu_tai_khoan: 'QUAN AN',
        });
      expect(bad.status).toBe(400);

      const good = await agent
        .put('/api/quan-ly/tai-khoan-nhan-tien')
        .set('X-CSRF-Token', csrfToken!)
        .send({
          ngan_hang: '970436 - Vietcombank',
          so_tai_khoan: '0123456789',
          ten_chu_tai_khoan: 'quan an ngon',
        });
      expect(good.status).toBe(200);
      expect(good.body.tai_khoan.ten_chu_tai_khoan).toBe('QUAN AN NGON');
    });
  });

  describe('TC-15: Quản lý nhân viên, khoá tức thì, khoá tạm 5 lần sai & bắt đổi mật khẩu (E5, E6)', () => {
    it('chặn khoá quản lý cuối cùng, khoá nhân viên có hiệu lực ngay, tạo tài khoản bắt đổi MK và tạm khoá sau 5 lần sai', async () => {
      const manager = await loginAs('quanly01');

      // Không được khoá tài khoản quản lý cuối cùng (U015 4a)
      const lockLastManager = await manager.agent
        .patch('/api/quan-ly/nhan-vien/1/khoa')
        .set('X-CSRF-Token', manager.csrfToken!);
      expect(lockLastManager.status).toBe(409);
      expect(lockLastManager.body.code).toBe('LAST_MANAGER_REQUIRED');

      // Nhân viên bếp đăng nhập xong bị quản lý khoá -> request kế tiếp bị văng ngay (E7/U015)
      const bep = await loginAs('bep01');
      expect((await bep.agent.get('/api/auth/me')).status).toBe(200);

      const lockBep = await manager.agent
        .patch('/api/quan-ly/nhan-vien/3/khoa')
        .set('X-CSRF-Token', manager.csrfToken!);
      expect(lockBep.status).toBe(200);

      const bepAfterLock = await bep.agent.get('/api/auth/me');
      expect(bepAfterLock.status).toBe(401);

      // Tạo tài khoản mới -> can_doi_mat_khau = true -> bị chặn gọi API chức năng cho tới khi đổi mật khẩu
      const created = await manager.agent
        .post('/api/quan-ly/nhan-vien')
        .set('X-CSRF-Token', manager.csrfToken!)
        .send({
          ten_dang_nhap: 'quanly02',
          ho_ten: 'Quản lý 02',
          mat_khau: 'TempPass@123',
          vai_tro: 'quản lý',
        });
      expect(created.status).toBe(201);
      expect(created.body.can_doi_mat_khau).toBe(true);

      const newMgr = await loginAs('quanly02', 'TempPass@123');
      expect(newMgr.res.status).toBe(200);
      expect(newMgr.res.body.can_doi_mat_khau).toBe(true);
      expect((await newMgr.agent.get('/api/quan-ly/mon')).status).toBe(403);

      const changePw = await newMgr.agent
        .post('/api/auth/doi-mat-khau')
        .set('X-CSRF-Token', newMgr.csrfToken!)
        .send({ mat_khau_cu: 'TempPass@123', mat_khau_moi: 'NewStrong@456' });
      expect(changePw.status).toBe(200);
      expect((await newMgr.agent.get('/api/quan-ly/mon')).status).toBe(200);

      // Sai mật khẩu 5 lần liên tiếp -> tạm khoá 429 kể cả khi nhập đúng mật khẩu ở lần 6
      for (let i = 1; i <= 4; i++) {
        const fail = await request(app)
          .post('/api/auth/dang-nhap')
          .send({ ten_dang_nhap: 'thungan01', mat_khau: 'WrongPass!' });
        expect(fail.status).toBe(401);
      }
      const fifthFail = await request(app)
        .post('/api/auth/dang-nhap')
        .send({ ten_dang_nhap: 'thungan01', mat_khau: 'WrongPass!' });
      expect(fifthFail.status).toBe(429);
      expect(fifthFail.body.code).toBe('LOGIN_TEMP_LOCKED');

      const correctWhileLocked = await request(app)
        .post('/api/auth/dang-nhap')
        .send({ ten_dang_nhap: 'thungan01', mat_khau: DEFAULT_PASSWORD });
      expect(correctWhileLocked.status).toBe(429);
    });
  });

  describe('Thống kê doanh thu & món bán chạy (/api/quan-ly/thong-ke)', () => {
    it('chỉ cho vai trò quản lý xem, chỉ tính hoá đơn Đã thanh toán và loại trừ món Huỷ', async () => {
      const manager = await loginAs('quanly01');
      const cashier = await loginAs('thungan01');
      const db = getDb();

      // Thu ngân gọi /api/quan-ly/thong-ke phải bị chặn 403
      expect((await cashier.agent.get('/api/quan-ly/thong-ke')).status).toBe(403);

      // Tạo 2 phiên: 1 phiên Đã đóng + hoá đơn Đã thanh toán (có 1 món Xong giá cũ 45k x2 + 1 món Huỷ),
      // 1 phiên Đã chốt + hoá đơn Chờ thanh toán (không được tính vào doanh thu)
      await db('thiet_bi').insert({ device_token: 'dev-stat-1', ngon_ngu: 'vi' });
      const ban = await db('ban').first();
      const now = new Date();

      const [phienPaid] = await db('phien')
        .insert({
          ma_ban: ban.ma_ban,
          ma_truy_cap: null,
          trang_thai: 'Đã đóng',
          thoi_gian_mo: now,
          thoi_gian_dong: now,
        })
        .returning('*');
      const [donPaid] = await db('don')
        .insert({
          ma_phien: phienPaid.ma_phien,
          ma_yeu_cau: 'STAT-REQ-1',
          device_token: 'dev-stat-1',
        })
        .returning('*');
      await db('mon_trong_don').insert([
        {
          ma_don: donPaid.ma_don,
          ma_mon: 1,
          so_luong: 2,
          don_gia_luc_dat: 45000,
          trang_thai: 'Xong',
        },
        {
          ma_don: donPaid.ma_don,
          ma_mon: 1,
          so_luong: 5,
          don_gia_luc_dat: 45000,
          trang_thai: 'Huỷ',
        },
      ]);
      await db('hoa_don').insert({
        ma_phien: phienPaid.ma_phien,
        tong_tien: 90000,
        hinh_thuc_khach_chon: 'Chuyển khoản',
        hinh_thuc_tt: 'Chuyển khoản',
        trang_thai: 'Đã thanh toán',
        thoi_gian_xac_nhan: now,
      });

      const [phienPending] = await db('phien')
        .insert({
          ma_ban: ban.ma_ban,
          ma_truy_cap: '654321',
          trang_thai: 'Đã chốt',
          thoi_gian_mo: now,
        })
        .returning('*');
      await db('hoa_don').insert({
        ma_phien: phienPending.ma_phien,
        tong_tien: 200000,
        hinh_thuc_tt: 'Tiền mặt',
        trang_thai: 'Chờ thanh toán',
      });

      // Đổi giá món trên menu lên 99.000đ -> thống kê vẫn phải giữ giá snapshot 45.000đ
      await db('mon').where('ma_mon', 1).update({ gia: 99000 });

      const res = await manager.agent.get('/api/quan-ly/thong-ke?ky=ngay');
      expect(res.status).toBe(200);
      expect(res.body.tong_quan.tong_doanh_thu).toBe(90000);
      expect(res.body.tong_quan.so_hoa_don).toBe(1);
      expect(res.body.tong_quan.tong_mon_da_ban).toBe(2);
      expect(res.body.mon_ban_chay).toHaveLength(1);
      expect(res.body.mon_ban_chay[0].so_luong_ban).toBe(2);
      expect(res.body.mon_ban_chay[0].doanh_thu).toBe(90000);
    });
  });
});
