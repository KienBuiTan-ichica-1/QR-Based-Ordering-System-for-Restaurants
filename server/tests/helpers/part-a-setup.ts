import http from 'http';
import type { Express } from 'express';
import bcrypt from 'bcryptjs';
import type { Server as SocketIOServer } from 'socket.io';
import request from 'supertest';
import { getDb } from '../../src/db/knex';
import { initSocketServer } from '../../src/socket';

export const TEST_PASSWORD = 'Password@123';

export interface SeededPartAData {
  banIds: Record<number, number>; // 1..10 -> ma_ban
  monBunBoId: number; // 45.000đ, Còn, Hiện
  monGoiCuonId: number; // 30.000đ, Còn, Hiện
  monComSuonHetId: number; // 50.000đ, Hết, Hiện
  monAnId: number; // 60.000đ, Còn, Ẩn
  taiKhoanNhanTienId: number;
}

export async function resetPartATestDatabase(): Promise<SeededPartAData> {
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

  const hash = await bcrypt.hash(TEST_PASSWORD, 8);

  await db('the_vi').insert([
    { ma_code: 'Cay', nhan_viet: 'Cay', nhan_anh: 'Spicy' },
    { ma_code: 'Ngọt', nhan_viet: 'Ngọt', nhan_anh: 'Sweet' },
    { ma_code: 'Chua', nhan_viet: 'Chua', nhan_anh: 'Sour' },
    { ma_code: 'Mặn', nhan_viet: 'Mặn', nhan_anh: 'Salty' },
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

  const insertedDishes = await db('mon')
    .insert([
      {
        ten_viet: 'Bún bò Huế',
        ten_anh: 'Hue Beef Noodle Soup',
        gia: 45000,
        ma_danh_muc: dm.ma_danh_muc,
        muc_cay: 2,
        tinh_trang: 'Còn',
        hien_thi: 'Hiện',
      },
      {
        ten_viet: 'Gỏi cuốn',
        ten_anh: 'Fresh Spring Rolls',
        gia: 30000,
        ma_danh_muc: dm.ma_danh_muc,
        muc_cay: 0,
        tinh_trang: 'Còn',
        hien_thi: 'Hiện',
      },
      {
        ten_viet: 'Cơm sườn',
        ten_anh: 'Grilled Pork Chop Rice',
        gia: 50000,
        ma_danh_muc: dm.ma_danh_muc,
        muc_cay: 0,
        tinh_trang: 'Hết',
        hien_thi: 'Hiện',
      },
      {
        ten_viet: 'Món đặc biệt (Ẩn)',
        ten_anh: 'Hidden Special',
        gia: 60000,
        ma_danh_muc: dm.ma_danh_muc,
        muc_cay: 1,
        tinh_trang: 'Còn',
        hien_thi: 'Ẩn',
      },
    ])
    .returning('*');

  const banRows = await db('ban')
    .insert(
      Array.from({ length: 10 }, (_, idx) => {
        const num = idx + 1;
        return {
          ten_ban: `Bàn ${String(num).padStart(2, '0')}`,
          khu_vuc: num <= 5 ? 'Khu A' : 'Khu B',
          trang_thai: 'Trống',
          ma_qr: `qr-ban-${String(num).padStart(2, '0')}`,
          da_co_hoa_don: false,
        };
      }),
    )
    .returning('*');

  const banIds: Record<number, number> = {};
  banRows.forEach((row, idx) => {
    banIds[idx + 1] = row.ma_ban;
  });

  const [bank] = await db('tai_khoan_nhan_tien')
    .insert({
      ngan_hang: '970422 - MB Bank',
      so_tai_khoan: '0123456789',
      ten_chu_tai_khoan: 'NHA HANG QR ORDER SANDBOX',
    })
    .returning('*');

  return {
    banIds,
    monBunBoId: insertedDishes[0].ma_mon,
    monGoiCuonId: insertedDishes[1].ma_mon,
    monComSuonHetId: insertedDishes[2].ma_mon,
    monAnId: insertedDishes[3].ma_mon,
    taiKhoanNhanTienId: bank.ma_tai_khoan,
  };
}

export async function loginStaff(
  app: Express,
  username: 'thungan01' | 'bep01' | 'quanly01',
  password = TEST_PASSWORD,
) {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/dang-nhap')
    .send({ ten_dang_nhap: username, mat_khau: password });

  const rawSetCookie = res.headers['set-cookie'];
  const cookieList: string[] = Array.isArray(rawSetCookie)
    ? rawSetCookie
    : rawSetCookie
      ? [rawSetCookie]
      : [];
  const cookieHeader = cookieList.map((c) => c.split(';')[0]).join('; ');

  return {
    agent,
    res,
    csrfToken: res.body.csrf_token as string,
    cookieHeader,
  };
}

export function extractCookieHeader(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return '';
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  return list.map((c) => c.split(';')[0]).join('; ');
}

/**
 * Khởi tạo HTTP + Socket.IO test server trên cổng ngẫu nhiên (port 0) cho TC-06 / TC-18,
 * dùng trực tiếp `initSocketServer` thật của ứng dụng để kiểm thử cả auth & emit.
 */
export async function startRealtimeTestServer(app: Express): Promise<{
  httpServer: http.Server;
  io: SocketIOServer;
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const httpServer = http.createServer(app);
  const io = initSocketServer(httpServer);

  await new Promise<void>((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = httpServer.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    httpServer,
    io,
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      io.close();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    },
  };
}
