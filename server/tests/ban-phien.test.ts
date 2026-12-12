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

describe('Bàn và Phiên phục vụ (TC-02, TC-03)', () => {
  let seeded: SeededPartAData;

  beforeEach(async () => {
    seeded = await resetPartATestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('TC-02: Thu ngân mở Bàn 05, khách nhập đúng mã 6 chữ số và mở trùng Bàn 05 bị từ chối 409', async () => {
    const thuNgan = await loginStaff(app, 'thungan01');
    expect(thuNgan.res.status).toBe(200);

    const ban05Id = seeded.banIds[5];

    // 1. Thu ngân mở Bàn 05 đang Trống
    const openRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);

    expect(openRes.status).toBe(201);
    expect(openRes.body.ma_truy_cap).toMatch(/^\d{6}$/);
    expect(openRes.body.trang_thai).toBe('Đang phục vụ');

    const db = getDb();
    const banAfterOpen = await db('ban').where('ma_ban', ban05Id).first();
    expect(banAfterOpen.trang_thai).toBe('Đang phục vụ');

    // 2. Khách nhập đúng mã 6 số -> nhận cookie device_token HttpOnly và PHIEN_TOKEN hợp lệ
    const customer = request.agent(app);
    const joinRes = await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: openRes.body.ma_truy_cap,
    });

    expect(joinRes.status).toBe(200);
    expect(joinRes.body.ma_phien).toBe(openRes.body.ma_phien);
    expect(joinRes.headers['set-cookie']).toBeDefined();

    const tokenRow = await db('phien_token')
      .where({ ma_phien: openRes.body.ma_phien, con_hieu_luc: true })
      .first();
    expect(tokenRow).toBeDefined();

    // 3. Mở Bàn 05 lần nữa khi đang Đang phục vụ -> bị từ chối 409 Conflict
    const openAgainRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);

    expect(openAgainRes.status).toBe(409);
  });

  it('TC-03: Sai mã 5 lần liên tiếp bị khoá 5 phút (HTTP 429) và nhập đúng mã trong lúc khoá vẫn bị từ chối', async () => {
    const thuNgan = await loginStaff(app, 'thungan01');
    const ban05Id = seeded.banIds[5];

    const openRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);
    expect(openRes.status).toBe(201);

    const validCode = openRes.body.ma_truy_cap as string;
    const wrongCode = validCode === '000000' ? '999999' : '000000';

    const customer = request.agent(app);

    // 4 lần nhập sai đầu tiên -> HTTP 401 kèm so_lan_con_lai giảm dần
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = await customer.post('/api/phien/vao').send({
        ma_ban: ban05Id,
        ma_truy_cap: wrongCode,
      });
      expect(res.status).toBe(401);
      expect(res.body.so_lan_con_lai).toBe(5 - attempt);
    }

    // Lần sai thứ 5 -> HTTP 429 kèm khoa_den
    const fifthRes = await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: wrongCode,
    });
    expect(fifthRes.status).toBe(429);
    expect(fifthRes.body.code).toBe('DEVICE_LOCKED');
    expect(fifthRes.body.khoa_den).toBeTruthy();

    // Ngay sau đó nhập ĐÚNG mã vẫn phải bị từ chối 429 cho tới khi hết hạn khoá
    const retryWithValidWhileLocked = await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: validCode,
    });
    expect(retryWithValidWhileLocked.status).toBe(429);
    expect(retryWithValidWhileLocked.body.code).toBe('DEVICE_LOCKED');
  });
});
