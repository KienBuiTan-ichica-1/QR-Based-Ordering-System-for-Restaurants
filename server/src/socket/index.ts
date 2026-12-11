import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env';
import { getDb } from '../db/knex';
import { verifyStaffCookie } from '../middlewares/auth';
import { logger } from '../utils/logger';
import { phienRoom, setSocketServer } from './emitters';

export const DEVICE_COOKIE_NAME = 'device_token';

/**
 * Trích xuất giá trị một cookie cụ thể từ header `Cookie` của Socket.IO handshake.
 */
export function parseCookieHeader(
  cookieHeader: string | undefined,
  cookieName: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === cookieName) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return undefined;
}

interface ActivePhienTokenRow {
  ma_phien: number;
}

/**
 * Tìm các phiên chưa đóng mà thiết bị có `PHIEN_TOKEN` đang còn hiệu lực (con_hieu_luc = TRUE).
 */
async function resolveActiveCustomerSessions(deviceToken: string): Promise<number[]> {
  const db = getDb();
  const rows = await db<ActivePhienTokenRow>('phien_token as pt')
    .join('phien as p', 'p.ma_phien', 'pt.ma_phien')
    .select('pt.ma_phien')
    .where('pt.device_token', deviceToken)
    .andWhere('pt.con_hieu_luc', true)
    .andWhereNot('p.trang_thai', 'Đã đóng');

  return rows.map((r) => r.ma_phien);
}

/**
 * Khởi tạo Socket.IO server gắn vào HTTP server của Express,
 * thực hiện xác thực cookie (`ma_session` cho nhân viên, `device_token` cho khách)
 * và phân phòng theo PA3 mục 6.4.
 */
export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  setSocketServer(io);

  io.on('connection', async (socket) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;

      // 1. Xác thực nhân viên qua cookie `ma_session` (kiểm tra tài khoản Mở & phiên chưa hết hạn)
      const staff = await verifyStaffCookie(cookieHeader);
      if (staff) {
        socket.data.staff = staff;
        if (staff.vai_tro === 'bếp') {
          await socket.join('bep');
          logger.debug({ socketId: socket.id, user: staff.ten_dang_nhap }, 'Socket joined room bep');
        } else if (staff.vai_tro === 'thu ngân') {
          await socket.join('thu_ngan');
          logger.debug(
            { socketId: socket.id, user: staff.ten_dang_nhap },
            'Socket joined room thu_ngan',
          );
        }
      }

      // 2. Xác thực khách qua cookie `device_token` -> kiểm tra PHIEN_TOKEN còn hiệu lực & phiên chưa đóng
      const deviceToken = parseCookieHeader(cookieHeader, DEVICE_COOKIE_NAME);
      if (deviceToken) {
        socket.data.device_token = deviceToken;
        const activePhienIds = await resolveActiveCustomerSessions(deviceToken);
        socket.data.ma_phien_list = activePhienIds;
        for (const maPhien of activePhienIds) {
          const room = phienRoom(maPhien);
          await socket.join(room);
          logger.debug({ socketId: socket.id, room }, 'Customer socket joined phien room');
        }
      }
    } catch (err) {
      logger.error({ err, socketId: socket.id }, 'Lỗi xác thực kết nối Socket.IO');
    }
  });

  return io;
}

export * from './emitters';
