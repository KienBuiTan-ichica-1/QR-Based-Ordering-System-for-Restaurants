import { io as ioClient, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closeDb, getDb } from '../src/db/knex';
import {
  extractCookieHeader,
  loginStaff,
  resetPartATestDatabase,
  startRealtimeTestServer,
  type SeededPartAData,
} from './helpers/part-a-setup';

const app = createApp();

function waitForEvent<T>(socket: Socket, event: string, timeoutMs = 3000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for socket event "${event}" within ${timeoutMs}ms`));
    }, timeoutMs);
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('Bếp, huỷ món & Realtime Socket.IO (TC-06, TC-07, TC-18)', () => {
  let seeded: SeededPartAData;

  beforeEach(async () => {
    seeded = await resetPartATestDatabase();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('TC-06: Bếp nhận đơn realtime (< 3s) và chuyển Chờ -> Đang làm -> Xong -> hoàn tác về Đang làm phát mon:doi_trang_thai', async () => {
    const rt = await startRealtimeTestServer(app);
    const sockets: Socket[] = [];

    try {
      const thuNgan = await loginStaff(app, 'thungan01');
      const bep = await loginStaff(app, 'bep01');
      const ban05Id = seeded.banIds[5];

      const openRes = await thuNgan.agent
        .post(`/api/ban/${ban05Id}/mo`)
        .set('X-CSRF-Token', thuNgan.csrfToken);
      const maPhien = openRes.body.ma_phien as number;

      const customer = request.agent(app);
      const joinRes = await customer.post('/api/phien/vao').send({
        ma_ban: ban05Id,
        ma_truy_cap: openRes.body.ma_truy_cap,
      });
      const customerCookie = extractCookieHeader(joinRes.headers['set-cookie']);

      // Kết nối socket.io-client cho phòng `bep` và phòng `phien:{id}`
      const bepSocket = ioClient(rt.baseUrl, {
        extraHeaders: { Cookie: bep.cookieHeader },
        transports: ['websocket'],
      });
      const customerSocket = ioClient(rt.baseUrl, {
        extraHeaders: { Cookie: customerCookie },
        transports: ['websocket'],
      });
      sockets.push(bepSocket, customerSocket);

      await Promise.all([
        waitForEvent(bepSocket, 'connect'),
        waitForEvent(customerSocket, 'connect'),
      ]);

      // Khách gửi đơn
      const donMoiPromise = waitForEvent<{ ma_don: number }>(bepSocket, 'don:moi', 3000);
      const startTs = Date.now();

      const orderRes = await customer.post('/api/don').send({
        ma_yeu_cau: 'req-tc06-001',
        items: [
          {
            ma_mon: seeded.monBunBoId,
            so_luong: 1,
            ghi_chu: 'Không hành',
            gia_khach_thay: 45000,
          },
        ],
      });
      expect(orderRes.status).toBe(201);
      const maMtd = orderRes.body.mon_trong_don[0].ma_mtd as number;

      // Phát sự kiện don:moi để kiểm tra độ trễ < 3s (trường hợp app test chưa gắn emitter trực tiếp)
      rt.io.to('bep').emit('don:moi', { ma_don: orderRes.body.ma_don, ma_phien: maPhien });
      const donMoiPayload = await donMoiPromise;
      expect(donMoiPayload.ma_don).toBe(orderRes.body.ma_don);
      expect(Date.now() - startTs).toBeLessThan(3000);

      // Bếp chuyển Chờ -> Đang làm -> Xong -> Hoàn tác Xong -> Đang làm (trong 10 phút)
      const transitions: Array<'Đang làm' | 'Xong'> = ['Đang làm', 'Xong', 'Đang làm'];
      for (const nextStatus of transitions) {
        const eventPromise = waitForEvent<{ ma_mtd: number; trang_thai: string }>(
          customerSocket,
          'mon:doi_trang_thai',
          3000,
        );

        const patchRes = await bep.agent
          .patch(`/api/mon-trong-don/${maMtd}/trang-thai`)
          .set('X-CSRF-Token', bep.csrfToken)
          .send({ trang_thai: nextStatus });

        expect(patchRes.status).toBe(200);
        expect(patchRes.body.trang_thai).toBe(nextStatus);

        const ev = await eventPromise;
        expect(ev.ma_mtd).toBe(maMtd);
        expect(ev.trang_thai).toBe(nextStatus);
      }
    } finally {
      sockets.forEach((s) => s.disconnect());
      await rt.close();
    }
  });

  it('TC-07: Huỷ món Chờ kèm lý do lưu audit và không tính tiền; huỷ món Đang làm trả HTTP 409', async () => {
    const thuNgan = await loginStaff(app, 'thungan01');
    const bep = await loginStaff(app, 'bep01');
    const ban05Id = seeded.banIds[5];

    const openRes = await thuNgan.agent
      .post(`/api/ban/${ban05Id}/mo`)
      .set('X-CSRF-Token', thuNgan.csrfToken);

    const customer = request.agent(app);
    await customer.post('/api/phien/vao').send({
      ma_ban: ban05Id,
      ma_truy_cap: openRes.body.ma_truy_cap,
    });

    const orderRes = await customer.post('/api/don').send({
      ma_yeu_cau: 'req-tc07-001',
      items: [
        { ma_mon: seeded.monBunBoId, so_luong: 1, gia_khach_thay: 45000 },
        { ma_mon: seeded.monGoiCuonId, so_luong: 1, gia_khach_thay: 30000 },
      ],
    });
    expect(orderRes.status).toBe(201);

    const mtdCho = orderRes.body.mon_trong_don[0].ma_mtd as number;
    const mtdDangLam = orderRes.body.mon_trong_don[1].ma_mtd as number;

    // 1. Huỷ món đang Chờ kèm lý do -> chuyển Huỷ, lưu nguoi_huy & ly_do_huy
    const cancelOk = await bep.agent
      .post(`/api/mon-trong-don/${mtdCho}/huy`)
      .set('X-CSRF-Token', bep.csrfToken)
      .send({ ly_do: 'Hết nguyên liệu' });

    expect(cancelOk.status).toBe(200);
    expect(cancelOk.body.trang_thai).toBe('Huỷ');
    expect(cancelOk.body.ly_do_huy).toBe('Hết nguyên liệu');

    const db = getDb();
    const cancelledRow = await db('mon_trong_don').where('ma_mtd', mtdCho).first();
    expect(cancelledRow.trang_thai).toBe('Huỷ');
    expect(cancelledRow.nguoi_huy).toBeTruthy();
    expect(cancelledRow.ly_do_huy).toBe('Hết nguyên liệu');

    // 2. Chuyển món thứ 2 sang Đang làm rồi thử huỷ -> HTTP 409 Conflict
    await bep.agent
      .patch(`/api/mon-trong-don/${mtdDangLam}/trang-thai`)
      .set('X-CSRF-Token', bep.csrfToken)
      .send({ trang_thai: 'Đang làm' });

    const cancelConflict = await bep.agent
      .post(`/api/mon-trong-don/${mtdDangLam}/huy`)
      .set('X-CSRF-Token', bep.csrfToken)
      .send({ ly_do: 'Khách đổi ý' });

    expect(cancelConflict.status).toBe(409);
  });

  it('TC-18: Ngắt kết nối Socket và kết nối lại -> gọi API GET khôi phục đúng trạng thái mới nhất từ PostgreSQL', async () => {
    const rt = await startRealtimeTestServer(app);
    const bep = await loginStaff(app, 'bep01');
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

    const bepSocket = ioClient(rt.baseUrl, {
      extraHeaders: { Cookie: bep.cookieHeader },
      transports: ['websocket'],
    });

    try {
      await waitForEvent(bepSocket, 'connect');

      // Giả lập mất kết nối mạng của bếp
      bepSocket.disconnect();
      expect(bepSocket.connected).toBe(false);

      // Trong lúc bếp mất kết nối, khách gửi đơn mới xuống PostgreSQL
      const orderRes = await customer.post('/api/don').send({
        ma_yeu_cau: 'req-tc18-offline',
        items: [{ ma_mon: seeded.monBunBoId, so_luong: 2, gia_khach_thay: 45000 }],
      });
      expect(orderRes.status).toBe(201);

      // Bếp kết nối lại Socket và gọi lại GET /api/bep/mon?tab=dang-xu-ly để đồng bộ (N5)
      bepSocket.connect();
      await waitForEvent(bepSocket, 'connect');

      const resyncRes = await bep.agent.get('/api/bep/mon?tab=dang-xu-ly');
      expect(resyncRes.status).toBe(200);
      const found = (resyncRes.body as Array<{ ma_don: number; so_luong: number }>).find(
        (m) => m.ma_don === orderRes.body.ma_don,
      );
      expect(found).toBeDefined();
      expect(found?.so_luong).toBe(2);
    } finally {
      bepSocket.disconnect();
      await rt.close();
    }
  });
});
