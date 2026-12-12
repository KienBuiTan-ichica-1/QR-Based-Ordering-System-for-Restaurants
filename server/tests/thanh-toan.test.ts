import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closeDb, getDb } from '../src/db/knex';
import {
  loginStaff,
  resetPartATestDatabase,
  type SeededPartAData,
} from './helpers/part-a-setup';

const app = createApp();

describe('Thanh toán, VietQR, đóng phiên & mở lại phiên (TC-09, TC-10, TC-11)', () => {
  let seeded: SeededPartAData;

  beforeEach(async () => {
    seeded = await resetPartATestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  async function setupBan05WithTwoItemsOneCancelled() {
    const thuNgan = await loginStaff(app, 'thungan01');
    const ban05Id = seeded.banIds[5];

    const openRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);
    const maPhien = openRes.body.ma_phien as number;

    const customer = request.agent(app);
    await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: openRes.body.ma_truy_cap,
    });

    // Khách gọi 2 Bún bò Huế (90.000đ) và 1 Gỏi cuốn (30.000đ)
    const orderRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-pay-001',
      items: [
        { ma_mon: seeded.monBunBoId, so_luong: 2, gia_khach_thay: 45000 },
        { ma_mon: seeded.monGoiCuonId, so_luong: 1, gia_khach_thay: 30000 },
      ],
    });
    expect(orderRes.status).toBe(201);

    // Đánh dấu món Gỏi cuốn bị Huỷ -> tổng tiền hợp lệ chỉ còn 2 * 45.000 = 90.000đ
    const db = getDb();
    const goiCuonMtdId = orderRes.body.mon_trong_don[1].ma_mtd as number;
    await db('mon_trong_don')
      .where('ma_mtd', goiCuonMtdId)
      .update({ trang_thai: 'Huỷ', ly_do_huy: 'Khách bỏ món' });

    return { thuNgan, customer, ban05Id, maPhien };
  }

  it('TC-09: Chốt đơn tính đúng tổng (bỏ món Huỷ), sinh QR VietQR đúng snapshot, chặn đơn mới và báo đã chuyển khoản chưa đóng bàn', async () => {
    const { customer, ban05Id } = await setupBan05WithTwoItemsOneCancelled();

    // 1. Chốt đơn
    const chotRes = await customer.post('/api/phien/chot').send({ xac_nhan: true });
    expect(chotRes.status).toBe(201);
    expect(chotRes.body.tong_tien).toBe(90000);
    expect(chotRes.body.trang_thai).toBe('Chờ thanh toán');
    expect(chotRes.body.snapshot_so_tai_khoan).toBe('0123456789');

    const maHoaDon = chotRes.body.ma_hoa_don as number;

    // 2. Chọn Chuyển khoản -> sinh QR VietQR đúng tài khoản snapshot, số tiền và mã hoá đơn
    const methodRes = await customer
      .put(`/api/hoa-don/${maHoaDon}/hinh-thuc`)
      .send({ hinh_thuc: 'Chuyển khoản' });

    expect(methodRes.status).toBe(200);
    expect(methodRes.body.vietqr).toBeDefined();
    expect(methodRes.body.vietqr.so_tai_khoan).toBe('0123456789');
    expect(methodRes.body.vietqr.so_tien).toBe(90000);
    expect(methodRes.body.vietqr.noi_dung).toBe(`HD${maHoaDon}`);
    expect(methodRes.body.vietqr.qr_url).toContain('970422-0123456789');

    // 3. Sau khi chốt -> gửi đơn mới bị từ chối (HTTP 403)
    const blockedOrderRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-after-lock',
      items: [{ ma_mon: seeded.monBunBoId, so_luong: 1, gia_khach_thay: 45000 }],
    });
    expect(blockedOrderRes.status).toBe(403);

    // 4. Khách bấm "Tôi đã chuyển khoản" -> chỉ gắn cờ, chưa đóng bàn
    const reportRes = await customer.post(`/api/hoa-don/${maHoaDon}/da-chuyen-khoan`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.da_bao_da_chuyen_khoan).toBe(true);

    const db = getDb();
    const banRow = await db('ban').where('ma_ban', ban05Id).first();
    expect(banRow.trang_thai).toBe('Chờ thanh toán');
  });

  it('TC-10: Xác nhận thanh toán song song (race condition) chỉ 1 thành công & 1 trả 409; đóng phiên, bàn Trống và thu hồi token', async () => {
    const { thuNgan, customer, ban05Id, maPhien } = await setupBan05WithTwoItemsOneCancelled();

    const chotRes = await customer.post('/api/phien/chot').send({ xac_nhan: true });
    expect(chotRes.status).toBe(201);
    const maHoaDon = chotRes.body.ma_hoa_don as number;

    // 2 request xác nhận thanh toán gửi song song (U011 kịch bản 4a)
    const [resA, resB] = await Promise.all([
      thuNgan.agent
        .post(`/api/hoa-don/${maHoaDon}/xac-nhan`)
        .set('X-CSRF-Token', thuNgan.csrfToken),
      thuNgan.agent
        .post(`/api/hoa-don/${maHoaDon}/xac-nhan`)
        .set('X-CSRF-Token', thuNgan.csrfToken),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    // Kiểm tra trạng thái nguyên tử trong PostgreSQL
    const db = getDb();
    const hdRow = await db('hoa_don').where('ma_hoa_don', maHoaDon).first();
    const phienRow = await db('phien').where('ma_phien', maPhien).first();
    const banRow = await db('ban').where('ma_ban', ban05Id).first();
    const activeTokens = await db('phien_token').where({ ma_phien: maPhien, con_hieu_luc: true });

    expect(hdRow.trang_thai).toBe('Đã thanh toán');
    expect(hdRow.nguoi_xac_nhan).toBeTruthy();
    expect(phienRow.trang_thai).toBe('Đã đóng');
    expect(phienRow.ma_truy_cap).toBeNull();
    expect(banRow.trang_thai).toBe('Trống');
    expect(banRow.da_co_hoa_don).toBe(true);
    expect(activeTokens).toHaveLength(0);

    // Token cũ đã bị thu hồi -> không thể gọi đơn được nữa
    const orderWithRevokedToken = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-after-close',
      items: [{ ma_mon: seeded.monBunBoId, so_luong: 1, gia_khach_thay: 45000 }],
    });
    expect(orderWithRevokedToken.status).toBe(403);
  });

  it('TC-11: Mở lại phiên khi khách đã báo chuyển khoản bắt buộc xac_nhan_canh_bao: true; hoá đơn cũ Đã huỷ, phiên & bàn về Đang phục vụ', async () => {
    const { thuNgan, customer, ban05Id, maPhien } = await setupBan05WithTwoItemsOneCancelled();

    const chotRes = await customer.post('/api/phien/chot').send({ xac_nhan: true });
    const maHoaDon = chotRes.body.ma_hoa_don as number;

    // Khách báo đã chuyển khoản
    const db = getDb();
    await db('hoa_don').where('ma_hoa_don', maHoaDon).update({
      da_bao_da_chuyen_khoan: true,
      thoi_gian_bao_chuyen_khoan: new Date(),
    });

    // 1. Không gửi xac_nhan_canh_bao: true -> bị chặn HTTP 409
    const blockedReopen = await thuNgan.agent
      .post(`/api/phien/${maPhien}/mo-lai`)
      .set('X-CSRF-Token', thuNgan.csrfToken)
      .send({});
    expect(blockedReopen.status).toBe(409);

    // 2. Gửi xac_nhan_canh_bao: true -> mở lại thành công
    const okReopen = await thuNgan.agent
      .post(`/api/phien/${maPhien}/mo-lai`)
      .set('X-CSRF-Token', thuNgan.csrfToken)
      .send({ xac_nhan_canh_bao: true });
    expect(okReopen.status).toBe(200);

    const hdRow = await db('hoa_don').where('ma_hoa_don', maHoaDon).first();
    const phienRow = await db('phien').where('ma_phien', maPhien).first();
    const banRow = await db('ban').where('ma_ban', ban05Id).first();

    expect(hdRow.trang_thai).toBe('Đã huỷ');
    expect(phienRow.trang_thai).toBe('Đang phục vụ');
    expect(banRow.trang_thai).toBe('Đang phục vụ');
  });
});
