import { getDb } from '../../db/knex';
import type { AccountStatus, StaffRole } from '../../types/express';

export interface PublicStaffRecord {
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  ho_ten: string;
  vai_tro: StaffRole;
  trang_thai: AccountStatus;
  can_doi_mat_khau: boolean;
  khoa_den: Date | null;
}

const PUBLIC_COLUMNS = [
  'ma_tai_khoan',
  'ten_dang_nhap',
  'ho_ten',
  'vai_tro',
  'trang_thai',
  'can_doi_mat_khau',
  'khoa_den',
] as const;

export const nhanVienRepository = {
  async listAll(): Promise<PublicStaffRecord[]> {
    return getDb()<PublicStaffRecord>('tai_khoan_nhan_vien')
      .select(...PUBLIC_COLUMNS)
      .orderBy('ma_tai_khoan', 'asc');
  },

  async findById(id: number): Promise<PublicStaffRecord | undefined> {
    return getDb()<PublicStaffRecord>('tai_khoan_nhan_vien')
      .select(...PUBLIC_COLUMNS)
      .where('ma_tai_khoan', id)
      .first();
  },

  async findByUsername(tenDangNhap: string): Promise<PublicStaffRecord | undefined> {
    return getDb()<PublicStaffRecord>('tai_khoan_nhan_vien')
      .select(...PUBLIC_COLUMNS)
      .where('ten_dang_nhap', tenDangNhap)
      .first();
  },

  async create(data: {
    ten_dang_nhap: string;
    mat_khau_bam: string;
    ho_ten: string;
    vai_tro: StaffRole;
  }): Promise<PublicStaffRecord> {
    const [created] = await getDb()('tai_khoan_nhan_vien')
      .insert({
        ten_dang_nhap: data.ten_dang_nhap,
        mat_khau_bam: data.mat_khau_bam,
        ho_ten: data.ho_ten,
        vai_tro: data.vai_tro,
        trang_thai: 'Mở',
        so_lan_sai_mat_khau: 0,
        can_doi_mat_khau: true, // U014 4c: mật khẩu ban đầu bắt đổi khi đăng nhập
      })
      .returning([...PUBLIC_COLUMNS]);
    return created as PublicStaffRecord;
  },

  async countActiveManagers(trx = getDb()): Promise<number> {
    const res = await trx('tai_khoan_nhan_vien')
      .where({ vai_tro: 'quản lý', trang_thai: 'Mở' })
      .count<{ count: string }[]>('* as count')
      .first();
    return Number(res?.count ?? 0);
  },

  async lockAccount(id: number): Promise<PublicStaffRecord> {
    return getDb().transaction(async (trx) => {
      const target = await trx<PublicStaffRecord>('tai_khoan_nhan_vien')
        .select(...PUBLIC_COLUMNS)
        .where('ma_tai_khoan', id)
        .forUpdate()
        .first();

      if (!target) {
        throw new Error('NOT_FOUND');
      }

      if (target.vai_tro === 'quản lý' && target.trang_thai === 'Mở') {
        const activeManagers = await this.countActiveManagers(trx);
        if (activeManagers <= 1) {
          throw new Error('LAST_MANAGER');
        }
      }

      const [updated] = await trx('tai_khoan_nhan_vien')
        .where('ma_tai_khoan', id)
        .update({ trang_thai: 'Khoá' })
        .returning([...PUBLIC_COLUMNS]);

      // Xoá toàn bộ phiên đăng nhập hiện có để khoá có hiệu lực tức thì (U015)
      await trx('phien_dang_nhap').where('ma_tai_khoan', id).del();

      return updated as PublicStaffRecord;
    });
  },

  async unlockAccount(id: number): Promise<PublicStaffRecord> {
    const [updated] = await getDb()('tai_khoan_nhan_vien')
      .where('ma_tai_khoan', id)
      .update({
        trang_thai: 'Mở',
        so_lan_sai_mat_khau: 0,
        khoa_den: null,
      })
      .returning([...PUBLIC_COLUMNS]);
    return updated as PublicStaffRecord;
  },

  async changeRole(id: number, vaiTro: StaffRole): Promise<PublicStaffRecord> {
    return getDb().transaction(async (trx) => {
      const target = await trx<PublicStaffRecord>('tai_khoan_nhan_vien')
        .select(...PUBLIC_COLUMNS)
        .where('ma_tai_khoan', id)
        .forUpdate()
        .first();

      if (!target) {
        throw new Error('NOT_FOUND');
      }

      if (
        target.vai_tro === 'quản lý' &&
        target.trang_thai === 'Mở' &&
        vaiTro !== 'quản lý'
      ) {
        const activeManagers = await this.countActiveManagers(trx);
        if (activeManagers <= 1) {
          throw new Error('LAST_MANAGER');
        }
      }

      const [updated] = await trx('tai_khoan_nhan_vien')
        .where('ma_tai_khoan', id)
        .update({ vai_tro: vaiTro })
        .returning([...PUBLIC_COLUMNS]);

      return updated as PublicStaffRecord;
    });
  },

  async resetPassword(id: number, matKhauBam: string): Promise<PublicStaffRecord> {
    return getDb().transaction(async (trx) => {
      const [updated] = await trx('tai_khoan_nhan_vien')
        .where('ma_tai_khoan', id)
        .update({
          mat_khau_bam: matKhauBam,
          can_doi_mat_khau: true,
          so_lan_sai_mat_khau: 0,
          khoa_den: null,
        })
        .returning([...PUBLIC_COLUMNS]);

      // Thu hồi phiên cũ để nhân viên đăng nhập lại bằng mật khẩu tạm và đổi mật khẩu
      await trx('phien_dang_nhap').where('ma_tai_khoan', id).del();

      return updated as PublicStaffRecord;
    });
  },
};
