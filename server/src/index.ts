import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app';
import { env } from './config/env';
import { closeDb } from './db/knex';
import { verifyStaffCookie } from './middlewares/auth';
import { donDepLuotAi } from './modules/ai/ai.routes';
import { logger } from './utils/logger';

const app = createApp();
const httpServer = http.createServer(app);

// Khung Socket.IO sẵn cho Người A (A-06), đã nối helper xác thực phòng bếp / thu ngân từ C-02
export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    credentials: true,
  },
});

io.on('connection', async (socket) => {
  const staff = await verifyStaffCookie(socket.handshake.headers.cookie);
  if (staff) {
    if (staff.vai_tro === 'bếp') {
      await socket.join('bep');
    } else if (staff.vai_tro === 'thu ngân') {
      await socket.join('thu_ngan');
    }
  }
  // TODO (Người A - A-06): Xác thực PHIEN_TOKEN cho khách để vào phòng `phien:{ma_phien}`
});

// Phần B (F9): mỗi giờ xoá lượt AI cũ hơn 24 giờ. unref() để hẹn giờ này không giữ tiến trình sống.
setInterval(() => {
  donDepLuotAi().catch((err) => logger.warn({ err }, 'Dọn lượt AI thất bại'));
}, 60 * 60 * 1000).unref();

httpServer.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server started');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down server');
  httpServer.close(async () => {
    await closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
