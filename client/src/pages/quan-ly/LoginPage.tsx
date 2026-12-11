import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { getHomeRouteForRole, useAuth } from '../../contexts/auth-context';
import { ApiError, apiRequest } from '../../lib/api';
import { Button } from '../../components/ui/Button';

/**
 * M13 — Nhân viên - Đăng nhập (U014, E6)
 * Hỗ trợ báo khoá tạm 5 lần sai mật khẩu và luồng bắt đổi mật khẩu (can_doi_mat_khau).
 */
export function LoginPage() {
  const { staff, loading, login, markPasswordChanged, logout } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form bắt buộc đổi mật khẩu khi can_doi_mat_khau = true
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changePwError, setChangePwError] = useState<string | null>(null);
  const [changingPw, setChangingPw] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (staff && !staff.can_doi_mat_khau) {
    return <Navigate to={getHomeRouteForRole(staff.vai_tro)} replace />;
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(username, password);
      if (loggedIn.can_doi_mat_khau) {
        setOldPassword(password);
      } else {
        navigate(getHomeRouteForRole(loggedIn.vai_tro), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Không thể đăng nhập. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setChangePwError(null);
    if (newPassword.length < 8) {
      setChangePwError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setChangePwError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setChangingPw(true);
    try {
      await apiRequest('/api/auth/doi-mat-khau', {
        method: 'POST',
        body: { mat_khau_cu: oldPassword, mat_khau_moi: newPassword },
      });
      markPasswordChanged();
      if (staff) {
        navigate(getHomeRouteForRole(staff.vai_tro), { replace: true });
      }
    } catch (err) {
      setChangePwError(err instanceof ApiError ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setChangingPw(false);
    }
  };

  if (staff && staff.can_doi_mat_khau) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Đổi mật khẩu bắt buộc</h1>
              <p className="text-xs text-slate-500">
                Xin chào {staff.ho_ten}, vui lòng đặt mật khẩu mới để tiếp tục.
              </p>
            </div>
          </div>

          {changePwError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {changePwError}
            </div>
          )}

          <form onSubmit={handleForceChangePassword} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => void logout()}>
                Đăng xuất
              </Button>
              <Button type="submit" disabled={changingPw}>
                {changingPw ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-lg font-bold text-white">
            QR
          </div>
          <h1 className="text-xl font-bold text-slate-900">Đăng nhập nhân viên</h1>
          <p className="mt-1 text-sm text-slate-500">
            Dành cho nhân viên bếp, thu ngân và quản lý
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Tên đăng nhập
            </label>
            <input
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: quanly01"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Mật khẩu</label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full py-2.5">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>
      </div>
    </div>
  );
}
