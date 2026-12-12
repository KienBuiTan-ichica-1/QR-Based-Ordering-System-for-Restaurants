import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './middlewares/error';
import { aiRouter } from './modules/ai/ai.routes';
import { authRouter } from './modules/auth/auth.routes';
import { banPhienRouter } from './modules/ban-phien/ban-phien.routes';
import { bepRouter, monTrongDonRouter } from './modules/bep/bep.routes';
import { donRouter } from './modules/don/don.routes';
import { hoaDonPhienBanRouter, hoaDonRouter } from './modules/hoa-don/hoa-don.routes';
import { menuRouter } from './modules/menu/menu.routes';
import { DISH_UPLOAD_DIR } from './modules/quan-ly/upload';
import { quanLyRouter } from './modules/quan-ly/quan-ly.routes';
import { thietBiRouter } from './modules/thiet-bi/thiet-bi.routes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  // Phục vụ ảnh món đã upload (tệp lưu trên server, CSDL chỉ giữ đường dẫn)
  app.use('/uploads/mon', express.static(DISH_UPLOAD_DIR));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  // --- Phần C (Xác thực & Quản lý) ---
  app.use('/api/auth', authRouter);
  app.use('/api/quan-ly', quanLyRouter);

  // --- Phần A (Bàn/Phiên, Đơn, Bếp, Hoá đơn — router riêng tránh conflict) ---
  app.use('/api', banPhienRouter);
  app.use('/api', hoaDonPhienBanRouter);
  app.use('/api/don', donRouter);
  app.use('/api/bep', bepRouter);
  app.use('/api/mon-trong-don', monTrongDonRouter);
  app.use('/api/hoa-don', hoaDonRouter);

  // --- Phần B (Menu khách, Thiết bị, AI — router riêng tránh conflict) ---
  app.use('/api/menu', menuRouter);
  app.use('/api/thiet-bi', thietBiRouter);
  app.use('/api/ai', aiRouter);

  app.use((_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Không tìm thấy đường dẫn API.' });
  });

  app.use(errorHandler);

  return app;
}
