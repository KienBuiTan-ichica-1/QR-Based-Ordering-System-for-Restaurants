import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { KeyRound, Lock, Plus, Unlock } from 'lucide-react';
import { StaffLayout } from '../../components/layout/StaffLayout';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import type { StaffRole } from '../../contexts/auth-context';
import { ApiError, apiRequest } from '../../lib/api';

interface StaffItem {
  ma_tai_khoan: number;
  ten_dang_nhap: string;
  ho_ten: string;
  vai_tro: StaffRole;
  trang_thai: 'Mở' | 'Khoá';
  can_doi_mat_khau: boolean;
  khoa_den: string | null;
}

/**
 * M14 — Quản lý - Tài khoản nhân viên (U015, E5)
 */
export function StaffManagementPage() {
  const [items, setItems] = useState<StaffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal tạo tài khoản
  const [createOpen, setCreateOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [vaiTro, setVaiTro] = useState<StaffRole>('bếp');
  const [creating, setCreating] = useState(false);

  // Modal đặt lại mật khẩu
  const [resetTarget, setResetTarget] = useState<StaffItem | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetting, setResetting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ items: StaffItem[] }>('/api/quan-ly/nhan-vien');
      setItems(res.items);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể tải danh sách nhân viên.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      await apiRequest('/api/quan-ly/nhan-vien', {
        method: 'POST',
        body: {
          ten_dang_nhap: username,
          ho_ten: hoTen,
          mat_khau: matKhau,
          vai_tro: vaiTro,
        },
      });
      setCreateOpen(false);
      setUsername('');
      setHoTen('');
      setMatKhau('');
      setVaiTro('bếp');
      setNotice({
        type: 'success',
        text: 'Đã tạo tài khoản nhân viên mới (nhân viên sẽ được yêu cầu đổi mật khẩu khi đăng nhập lần đầu).',
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể tạo tài khoản.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleChangeRole = async (item: StaffItem, newRole: StaffRole) => {
    if (newRole === item.vai_tro) return;
    try {
      await apiRequest(`/api/quan-ly/nhan-vien/${item.ma_tai_khoan}/vai-tro`, {
        method: 'PATCH',
        body: { vai_tro: newRole },
      });
      setNotice({
        type: 'success',
        text: `Đã đổi vai trò của "${item.ten_dang_nhap}" sang ${newRole}.`,
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể đổi vai trò.',
      });
      await loadAll();
    }
  };

  const handleToggleLock = async (item: StaffItem) => {
    const isLocked = item.trang_thai === 'Khoá';
    const action = isLocked ? 'mo-khoa' : 'khoa';
    try {
      await apiRequest(`/api/quan-ly/nhan-vien/${item.ma_tai_khoan}/${action}`, {
        method: 'PATCH',
      });
      setNotice({
        type: 'success',
        text: isLocked
          ? `Đã mở khoá tài khoản "${item.ten_dang_nhap}".`
          : `Đã khoá tài khoản "${item.ten_dang_nhap}" (có hiệu lực ngay).`,
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái tài khoản.',
      });
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    try {
      await apiRequest(`/api/quan-ly/nhan-vien/${resetTarget.ma_tai_khoan}/dat-lai-mat-khau`, {
        method: 'POST',
        body: { mat_khau_moi: resetPasswordVal },
      });
      setNotice({
        type: 'success',
        text: `Đã đặt lại mật khẩu cho "${resetTarget.ten_dang_nhap}". Nhân viên sẽ phải đổi mật khẩu ở lần đăng nhập kế tiếp.`,
      });
      setResetTarget(null);
      setResetPasswordVal('');
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Đặt lại mật khẩu thất bại.',
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <StaffLayout title="M14 — Tài khoản nhân viên">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tài khoản nhân viên</h1>
          <p className="text-sm text-slate-500">
            Tạo tài khoản, phân vai trò (bếp, thu ngân, quản lý), khoá/mở khoá và đặt lại mật khẩu.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Thêm tài khoản
        </Button>
      </div>

      {notice && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Tên đăng nhập</th>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Vai trò</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách nhân viên...
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.ma_tai_khoan} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900">
                    {item.ten_dang_nhap}
                  </td>
                  <td className="px-4 py-3 text-slate-800">
                    {item.ho_ten}
                    {item.can_doi_mat_khau && (
                      <span className="ml-2">
                        <Badge tone="amber">Cần đổi MK</Badge>
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.vai_tro}
                      onChange={(e) => void handleChangeRole(item, e.target.value as StaffRole)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="bếp">Bếp</option>
                      <option value="thu ngân">Thu ngân</option>
                      <option value="quản lý">Quản lý</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={item.trang_thai === 'Mở' ? 'green' : 'red'}>
                      {item.trang_thai}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setResetTarget(item);
                          setResetPasswordVal('');
                        }}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Đặt lại MK
                      </Button>
                      <Button
                        size="sm"
                        variant={item.trang_thai === 'Mở' ? 'danger' : 'secondary'}
                        onClick={() => void handleToggleLock(item)}
                      >
                        {item.trang_thai === 'Mở' ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Khoá
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            Mở khoá
                          </>
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal tạo tài khoản */}
      <Modal
        open={createOpen}
        title="Thêm tài khoản nhân viên"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Tên đăng nhập</label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: bep02"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Họ tên</label>
            <input
              type="text"
              required
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="Nguyễn Văn B"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Mật khẩu ban đầu (tối thiểu 8 ký tự)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={matKhau}
              onChange={(e) => setMatKhau(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Vai trò</label>
            <select
              value={vaiTro}
              onChange={(e) => setVaiTro(e.target.value as StaffRole)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="bếp">Bếp</option>
              <option value="thu ngân">Thu ngân</option>
              <option value="quản lý">Quản lý</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal đặt lại mật khẩu */}
      <Modal
        open={Boolean(resetTarget)}
        title={`Đặt lại mật khẩu — ${resetTarget?.ten_dang_nhap ?? ''}`}
        onClose={() => setResetTarget(null)}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-sm text-slate-600">
            Mật khẩu tạm sẽ có hiệu lực ngay; phiên đăng nhập cũ bị thu hồi và nhân viên phải đổi
            mật khẩu mới ở lần đăng nhập kế tiếp.
          </p>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Mật khẩu tạm mới (tối thiểu 8 ký tự)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setResetTarget(null)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={resetting}>
              {resetting ? 'Đang lưu...' : 'Xác nhận đặt lại'}
            </Button>
          </div>
        </form>
      </Modal>
    </StaffLayout>
  );
}
