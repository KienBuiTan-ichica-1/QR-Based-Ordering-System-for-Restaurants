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

describe('Gửi đơn và kiểm tra nghiệp vụ giỏ hàng (TC-04, TC-05)', () => {
  let seeded: SeededPartAData;

  beforeEach(async () => {
    seeded = await resetPartATestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  async function openBan05AndJoinCustomer() {
    const thuNgan = await loginStaff(app, 'thungan01');
    const ban05Id = seeded.banIds[5];
    const openRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);

    const customer = request.agent(app);
    await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: openRes.body.ma_truy_cap,
    });

    return {
      thuNgan,
      customer,
      maBan: ban05Id,
      maPhien: openRes.body.ma_phien as number,
    };
  }

  it('TC-04: Gửi đơn hợp lệ lưu snapshot don_gia_luc_dat, chống gửi trùng ma_yeu_cau và chặn ghi chú > 200 ký tự', async () => {
    const { customer, maPhien } = await openBan05AndJoinCustomer();

    const payload = {
      ma_yeu_cau: 'req-tc04-001',
      items: [
        {
          ma_mon: seeded.monBunBoId,
          so_luong: 2,
          ghi_chu: 'Ít hành, không rau mùi',
          gia_khach_thay: 45000,
        },
      ],
    };

    // 1. Gửi đơn lần 1 -> 201 Created, lưu snapshot don_gia_luc_dat = 45000
    const res1 = await customer.post('/api/don').send(payload);
    expect(res1.status).toBe(201);
    expect(res1.body.ma_phien).toBe(maPhien);
    expect(res1.body.mon_trong_don).toHaveLength(1);
    expect(res1.body.mon_trong_don[0].don_gia_luc_dat).toBe(45000);
    expect(res1.body.mon_trong_don[0].ghi_chu).toBe('Ít hành, không rau mùi');

    // 2. Gửi lại đúng payload cùng ma_yeu_cau -> trả về đơn cũ, không tạo đơn trùng
    const res2 = await customer.post('/api/don').send(payload);
    expect([200, 201]).toContain(res2.status);
    expect(res2.body.ma_don).toBe(res1.body.ma_don);

    const db = getDb();
    const donCount = await db('don').where('ma_phien', maPhien).count<{ count: string }[]>('ma_don as count');
    expect(Number(donCount[0].count)).toBe(1);

    // 3. Ghi chú 201 ký tự -> HTTP 400
    const longNoteRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc04-long-note',
      items: [
        {
          ma_mon: seeded.monBunBoId,
          so_luong: 1,
          ghi_chu: 'a'.repeat(201),
          gia_khach_thay: 45000,
        },
      ],
    });
    expect(longNoteRes.status).toBe(400);
  });

  it('TC-05: Từ chối đơn khi giá đổi (409), món Hết/Ẩn (422) hoặc phiên Đã chốt (403)', async () => {
    const { customer, maPhien } = await openBan05AndJoinCustomer();
    const db = getDb();

    // 1. Đổi giá Bún bò Huế từ 45.000 -> 55.000 sau khi khách đã thêm giỏ
    await db('mon').where('ma_mon', seeded.monBunBoId).update({ gia: 55000 });

    const priceChangedRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc05-price',
      items: [
        {
          ma_mon: seeded.monBunBoId,
          so_luong: 1,
          gia_khach_thay: 45000,
        },
      ],
    });
    expect(priceChangedRes.status).toBe(409);
    expect(priceChangedRes.body.code).toBe('PRICE_CHANGED');
    expect(priceChangedRes.body.details?.changed_items?.[0]?.gia_moi).toBe(55000);

    // 2. Gửi món Hết (Cơm sườn) -> HTTP 422
    const outOfStockRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc05-het',
      items: [
        {
          ma_mon: seeded.monComSuonHetId,
          so_luong: 1,
          gia_khach_thay: 50000,
        },
      ],
    });
    expect(outOfStockRes.status).toBe(422);

    // 3. Gửi món Ẩn -> HTTP 422
    const hiddenDishRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc05-an',
      items: [
        {
          ma_mon: seeded.monAnId,
          so_luong: 1,
          gia_khach_thay: 60000,
        },
      ],
    });
    expect(hiddenDishRes.status).toBe(422);

    // 4. Khi phiên chuyển sang 'Đã chốt' -> gửi đơn bị từ chối HTTP 403
    await db('phien').where('ma_phien', maPhien).update({ trang_thai: 'Đã chốt' });
    const lockedSessionRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc05-chot',
      items: [
        {
          ma_mon: seeded.monGoiCuonId,
          so_luong: 1,
          gia_khach_thay: 30000,
        },
      ],
    });
    expect(lockedSessionRes.status).toBe(403);
  });
});
