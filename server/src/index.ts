import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { closeDb } from './db/knex';
import { initSocketServer } from './socket';
import { donDepLuotAi } from './modules/ai/ai.routes';
import { logger } from './utils/logger';

const app = createApp();
const httpServer = http.createServer(app);

export const io = initSocketServer(httpServer);

// Phần B (F9): mỗi giờ xoá lượt AI cũ hơn 24 giờ. unref() để hẹn giờ này không giữ tiến trình sống.
setInterval(() => {
  donDepLuotAi().catch((err) => logger.warn({ err }, 'Dọn lượt AI thất bại'));
}, 60 * 60 * 1000).unref();

httpServer.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server started');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down server');
  io.close();
  httpServer.close(async () => {
    await closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
