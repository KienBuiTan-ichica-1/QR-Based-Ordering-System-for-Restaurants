import { getDb } from '../../db/knex';
import type { AccountStatus, StaffRole } from '../../types/express';

export interface StaffAccountRecord {
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  mat_khau_bam: string;
  ho_ten: string;
  vai_tro: StaffRole;
  trang_thai: AccountStatus;
  so_lan_sai_mat_khau: number;
  can_doi_mat_khau: boolean;
  khoa_den: Date | null;
}

export const authRepository = {
  async findAccountByUsername(tenDangNhap: string): Promise<StaffAccountRecord | undefined> {
    return getDb()<StaffAccountRecord>('tai_khoan_nhan_vien')
      .where('ten_dang_nhap', tenDangNhap)
      .first();
  },

  async findAccountById(maTaiKhoan: number): Promise<StaffAccountRecord | undefined> {
    return getDb()<StaffAccountRecord>('tai_khoan_nhan_vien')
      .where('ma_tai_khoan', maTaiKhoan)
      .first();
  },

  async updateLoginFailure(
    maTaiKhoan: number,
    soLanSai: number,
    khoaDen: Date | null,
  ): Promise<void> {
    await getDb()('tai_khoan_nhan_vien').where('ma_tai_khoan', maTaiKhoan).update({
      so_lan_sai_mat_khau: soLanSai,
      khoa_den: khoaDen,
    });
  },

  async resetLoginFailures(maTaiKhoan: number): Promise<void> {
    await getDb()('tai_khoan_nhan_vien').where('ma_tai_khoan', maTaiKhoan).update({
      so_lan_sai_mat_khau: 0,
      khoa_den: null,
    });
  },

  async createSession(
    maSession: string,
    maTaiKhoan: number,
    expiresAt: Date,
  ): Promise<void> {
    const now = new Date();
    await getDb()('phien_dang_nhap').insert({
      ma_session: maSession,
      ma_tai_khoan: maTaiKhoan,
      thoi_gian_dang_nhap: now,
      thoi_gian_cuoi_thao_tac: now,
      thoi_gian_het_han: expiresAt,
    });
  },

  async deleteSession(maSession: string): Promise<void> {
    await getDb()('phien_dang_nhap').where('ma_session', maSession).del();
  },

  async updatePassword(maTaiKhoan: number, matKhauBam: string): Promise<void> {
    await getDb()('tai_khoan_nhan_vien').where('ma_tai_khoan', maTaiKhoan).update({
      mat_khau_bam: matKhauBam,
      can_doi_mat_khau: false,
    });
  },
};
