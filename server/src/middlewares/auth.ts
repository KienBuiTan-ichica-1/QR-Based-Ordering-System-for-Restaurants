import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { getDb } from '../db/knex';
import type { AccountStatus, StaffRole, StaffUser } from '../types/express';
import { AppError } from '../utils/errors';

export const SESSION_COOKIE_NAME = 'ma_session';
export const CSRF_COOKIE_NAME = 'csrf_token';

export function buildCookieOptions(httpOnly: boolean) {
  return {
    httpOnly,
    sameSite: 'lax' as const,
    secure: env.COOKIE_SECURE,
    path: '/',
  };
}

export function generateRandomToken(byteLength = 32): string {
  return crypto.randomBytes(byteLength).toString('hex');
}

interface SessionStaffRow {
  ma_session: string;
  thoi_gian_het_han: Date;
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  ho_ten: string;
  vai_tro: StaffRole;
  trang_thai: AccountStatus;
  can_doi_mat_khau: boolean;
}

/**
 * Hàm lõi xác thực phiên nhân viên từ ma_session.
 * Kiểm tra trạng thái tài khoản trực tiếp từ CSDL ở mọi yêu cầu để khoá có hiệu lực ngay (E7, U015).
 */
export async function resolveStaffSession(
  maSession: string | undefined,
  touchSlidingExpiry = true,
): Promise<{ user: StaffUser | null; reason?: 'UNAUTHENTICATED' | 'SESSION_EXPIRED' | 'ACCOUNT_LOCKED' }> {
  if (!maSession || typeof maSession !== 'string') {
    return { user: null, reason: 'UNAUTHENTICATED' };
  }

  const db = getDb();
  const row = await db<SessionStaffRow>('phien_dang_nhap as p')
    .join('tai_khoan_nhan_vien as tk', 'tk.ma_tai_khoan', 'p.ma_tai_khoan')
    .select(
      'p.ma_session',
      'p.thoi_gian_het_han',
      'tk.ma_tai_khoan',
      'tk.ten_dang_nhap',
      'tk.ho_ten',
      'tk.vai_tro',
      'tk.trang_thai',
      'tk.can_doi_mat_khau',
    )
    .where('p.ma_session', maSession)
    .first();

  if (!row) {
    return { user: null, reason: 'UNAUTHENTICATED' };
  }

  const now = new Date();
  if (new Date(row.thoi_gian_het_han) <= now) {
    await db('phien_dang_nhap').where('ma_session', maSession).del();
    return { user: null, reason: 'SESSION_EXPIRED' };
  }

  if (row.trang_thai !== 'Mở') {
    await db('phien_dang_nhap').where('ma_tai_khoan', row.ma_tai_khoan).del();
    return { user: null, reason: 'ACCOUNT_LOCKED' };
  }

  if (touchSlidingExpiry) {
    const newExpiry = new Date(now.getTime() + env.SESSION_IDLE_HOURS * 60 * 60 * 1000);
    await db('phien_dang_nhap')
      .where('ma_session', maSession)
      .update({
        thoi_gian_cuoi_thao_tac: now,
        thoi_gian_het_han: newExpiry,
      });
  }

  return {
    user: {
      ma_tai_khoan: row.ma_tai_khoan,
      ten_dang_nhap: row.ten_dang_nhap,
      ho_ten: row.ho_ten,
      vai_tro: row.vai_tro,
      trang_thai: row.trang_thai,
      can_doi_mat_khau: row.can_doi_mat_khau,
      ma_session: row.ma_session,
    },
  };
}

/**
 * Middleware C-02: xác thực nhân viên cho mọi API phía nhân viên.
 * Người A và C cùng import middleware này.
 */
export async function requireStaffAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const maSession = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    const { user, reason } = await resolveStaffSession(maSession, true);

    if (!user) {
      res.clearCookie(SESSION_COOKIE_NAME, buildCookieOptions(true));
      if (reason === 'ACCOUNT_LOCKED') {
        throw new AppError(
          403,
          'ACCOUNT_LOCKED',
          'Tài khoản đã bị khoá. Vui lòng liên hệ quản lý.',
        );
      }
      if (reason === 'SESSION_EXPIRED') {
        throw new AppError(
          401,
          'SESSION_EXPIRED',
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        );
      }
      throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập để tiếp tục.');
    }

    req.staff = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Helper C-02 cho Người A dùng trong Socket.IO handshake (phòng `bep`, `thu_ngan`).
 */
export async function verifyStaffCookie(
  cookieHeader: string | undefined,
): Promise<StaffUser | null> {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  let sessionId: string | undefined;
  for (const part of parts) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === SESSION_COOKIE_NAME) {
      sessionId = decodeURIComponent(rest.join('='));
      break;
    }
  }
  const { user } = await resolveStaffSession(sessionId, false);
  return user;
}
