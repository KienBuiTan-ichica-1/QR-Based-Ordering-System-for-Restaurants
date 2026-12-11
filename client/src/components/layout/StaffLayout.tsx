import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, KeyRound, LogOut, QrCode, Users, UtensilsCrossed } from 'lucide-react';
import { useAuth } from '../../contexts/auth-context';
import { ApiError, apiRequest } from '../../lib/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

/**
 * Khung giao diện nhân viên dùng chung cho cả M08–M10 (Người A) và M11–M14 (Người C).
 * Có sẵn thanh điều hướng theo vai trò, nút Đổi mật khẩu và nút Đăng xuất (PA3 mục 5.1 & 6.3).
 */
export function StaffLayout({ title, children }: { title: string; children: ReactNode }) {
  const { staff, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/dang-nhap', { replace: true });
  };

  const openChangePassword = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwError(null);
    setPwSuccess(null);
    setPwModalOpen(true);
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    if (newPassword.length < 8) {
      setPwError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/doi-mat-khau', {
        method: 'POST',
        body: { mat_khau_cu: oldPassword, mat_khau_moi: newPassword },
      });
      setPwSuccess('Đổi mật khẩu thành công.');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setSavingPw(false);
    }
  };

  const managerNav = [
    { to: '/quan-ly/thuc-don', label: 'Thực đơn & Danh mục', icon: UtensilsCrossed },
    { to: '/quan-ly/ban', label: 'Bàn, QR & Thanh toán', icon: QrCode },
    { to: '/quan-ly/nhan-vien', label: 'Nhân viên', icon: Users },
    { to: '/quan-ly/thong-ke', label: 'Thống kê', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white font-bold">
                QR
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Quản lý quán ăn</p>
                <p className="text-xs text-slate-500">{title}</p>
              </div>
            </div>

            {staff?.vai_tro === 'quản lý' && (
              <nav className="hidden items-center gap-1 md:flex">
                {managerNav.map(({ to, label, icon: Icon }) => {
                  const active = location.pathname.startsWith(to);
                  return (
                    <Link
                      key={to}
                      to={to}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {staff && (
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-800">{staff.ho_ten}</p>
                <Badge tone="blue">{staff.vai_tro}</Badge>
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={openChangePassword} title="Đổi mật khẩu">
              <KeyRound className="h-4 w-4" />
              <span className="hidden sm:inline">Đổi MK</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </Button>
          </div>
        </div>

        {staff?.vai_tro === 'quản lý' && (
          <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
            {managerNav.map(({ to, label, icon: Icon }) => {
              const active = location.pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>

      <Modal open={pwModalOpen} title="Đổi mật khẩu" onClose={() => setPwModalOpen(false)}>
        {pwError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {pwError}
          </div>
        )}
        {pwSuccess && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {pwSuccess}
          </div>
        )}
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Mật khẩu hiện tại
            </label>
            <input
              type="password"
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Mật khẩu mới (tối thiểu 8 ký tự)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Xác nhận mật khẩu mới
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPwModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" disabled={savingPw}>
              {savingPw ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
