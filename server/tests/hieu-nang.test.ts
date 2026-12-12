import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closeDb } from '../src/db/knex';
import {
  loginStaff,
  resetPartATestDatabase,
  type SeededPartAData,
} from './helpers/part-a-setup';

const app = createApp();

describe('Kiểm thử hiệu năng đồng thời 10 bàn (TC-19 / N1)', () => {
  let seeded: SeededPartAData;

  beforeEach(async () => {
    seeded = await resetPartATestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('TC-19: 10 bàn mở phiên và gửi đơn đồng thời hoàn tất dưới 3000ms', async () => {
    const thuNgan = await loginStaff(app, 'thungan01');
    expect(thuNgan.res.status).toBe(200);

    const tableNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const durations = await Promise.all(
      tableNumbers.map(async (tableNo) => {
        const start = performance.now();
        const maBan = seeded.banIds[tableNo];

        // 1. Mở bàn
        const openRes = await thuNgan.agent
          .post(`/api/ban/${maBan}/mo`)
          .set('X-CSRF-Token', thuNgan.csrfToken);
        expect(openRes.status).toBe(201);

        // 2. Khách vào bàn bằng mã 6 số
        const customer = request.agent(app);
        const joinRes = await customer.post('/api/phien/vao').send({
          ma_ban: maBan,
          ma_truy_cap: openRes.body.ma_truy_cap,
        });
        expect(joinRes.status).toBe(200);

        // 3. Khách gửi đơn gọi món
        const orderRes = await customer.post('/api/don').send({
          ma_yeu_cau: `req-perf-ban-${tableNo}`,
          items: [
            {
              ma_mon: seeded.monBunBoId,
              so_luong: 1,
              ghi_chu: `Bàn ${tableNo}`,
              gia_khach_thay: 45000,
            },
          ],
        });
        expect(orderRes.status).toBe(201);

        return performance.now() - start;
      }),
    );

    const maxMs = Math.max(...durations);
    const avgMs = durations.reduce((sum, d) => sum + d, 0) / durations.length;

    // Yêu cầu N1: thời gian phản hồi tối đa dưới 3000ms khi 10 bàn hoạt động đồng thời
    expect(avgMs).toBeLessThan(3000);
    expect(maxMs).toBeLessThan(3000);
  });
});
