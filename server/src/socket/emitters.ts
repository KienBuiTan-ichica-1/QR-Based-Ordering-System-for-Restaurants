import type { Server as SocketIOServer } from 'socket.io';
import { logger } from '../utils/logger';

let ioInstance: SocketIOServer | null = null;

export function setSocketServer(io: SocketIOServer): void {
  ioInstance = io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

export function phienRoom(maPhien: number): string {
  return `phien:${maPhien}`;
}

export interface DonMoiPayload {
  ma_don: number;
  ma_phien: number;
  ma_ban: number;
  ten_ban?: string;
  thoi_gian_gui: string | Date;
  mon_trong_don: Array<{
    ma_mtd: number;
    ma_mon: number;
    ten_mon?: string;
    so_luong: number;
    ghi_chu?: string | null;
    trang_thai: string;
  }>;
}

export interface MonDoiTrangThaiPayload {
  ma_mtd: number;
  ma_don?: number;
  ma_mon?: number;
  trang_thai: string;
  ly_do_huy?: string | null;
  thoi_gian_doi_trang_thai?: string | Date;
}

export interface MonHetPayload {
  ma_mon: number;
  tinh_trang: 'Còn' | 'Hết';
}

export interface BanDoiTrangThaiPayload {
  ma_ban: number;
  ten_ban?: string;
  trang_thai: string;
  ma_phien?: number | null;
  ma_truy_cap?: string | null;
  da_bao_da_chuyen_khoan?: boolean;
}

export interface HoaDonCapNhatPayload {
  ma_hoa_don: number;
  ma_phien: number;
  trang_thai: string;
  hinh_thuc_tt?: string | null;
  thoi_gian_xac_nhan?: string | Date | null;
}

/**
 * Phát sự kiện `don:moi` tới phòng `bep` khi khách gửi đơn thành công.
 */
export function emitDonMoi(payload: DonMoiPayload): void {
  if (!ioInstance) {
    logger.debug({ event: 'don:moi' }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  ioInstance.to('bep').emit('don:moi', payload);
}

/**
 * Phát sự kiện `mon:doi_trang_thai` tới phòng `phien:{maPhien}` và `bep`.
 */
export function emitMonDoiTrangThai(maPhien: number, payload: MonDoiTrangThaiPayload): void {
  if (!ioInstance) {
    logger.debug({ event: 'mon:doi_trang_thai', maPhien }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  ioInstance.to([phienRoom(maPhien), 'bep']).emit('mon:doi_trang_thai', payload);
}

/**
 * Phát sự kiện `mon:het` tới các phòng `phien:{maPhien}` đang mở và `bep`.
 */
export function emitMonHet(maPhienList: number[], payload: MonHetPayload): void {
  if (!ioInstance) {
    logger.debug({ event: 'mon:het' }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  const rooms = [...maPhienList.map(phienRoom), 'bep'];
  ioInstance.to(rooms).emit('mon:het', payload);
}

/**
 * Phát sự kiện `ban:doi_trang_thai` tới phòng `thu_ngan`.
 */
export function emitBanDoiTrangThai(payload: BanDoiTrangThaiPayload): void {
  if (!ioInstance) {
    logger.debug({ event: 'ban:doi_trang_thai' }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  ioInstance.to('thu_ngan').emit('ban:doi_trang_thai', payload);
}

/**
 * Phát sự kiện `hoa_don:cap_nhat` tới phòng `phien:{maPhien}`.
 * Lưu ý D7/A8: khi đóng phiên, luôn gọi hàm này TRƯỚC `emitPhienThuHoi(maPhien)`.
 */
export function emitHoaDonCapNhat(maPhien: number, payload: HoaDonCapNhatPayload): void {
  if (!ioInstance) {
    logger.debug({ event: 'hoa_don:cap_nhat', maPhien }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  ioInstance.to(phienRoom(maPhien)).emit('hoa_don:cap_nhat', payload);
}

/**
 * Phát sự kiện `phien:thu_hoi` tới phòng `phien:{maPhien}`,
 * sau đó đưa toàn bộ socket trong phòng này rời phòng.
 */
export function emitPhienThuHoi(maPhien: number): void {
  if (!ioInstance) {
    logger.debug({ event: 'phien:thu_hoi', maPhien }, 'Socket.IO chưa khởi tạo, bỏ qua emit');
    return;
  }
  const room = phienRoom(maPhien);
  ioInstance.to(room).emit('phien:thu_hoi', { ma_phien: maPhien });
  ioInstance.in(room).socketsLeave(room);
}
