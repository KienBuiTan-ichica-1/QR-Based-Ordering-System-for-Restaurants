import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { getHomeRouteForRole, useAuth, type StaffRole } from './contexts/auth-context';
import { CashierTableDetailPage } from './pages/bep-thu-ngan/CashierTableDetailPage';
import { CashierTablesPage } from './pages/bep-thu-ngan/CashierTablesPage';
import { KitchenPlaceholderPage } from './pages/bep-thu-ngan/KitchenPlaceholderPage';
import { CustomerPlaceholderPage } from './pages/khach/CustomerPlaceholderPage';
import { LoginPage } from './pages/quan-ly/LoginPage';
import { MenuManagementPage } from './pages/quan-ly/MenuManagementPage';
import { StaffManagementPage } from './pages/quan-ly/StaffManagementPage';
import { StatisticsPage } from './pages/quan-ly/StatisticsPage';
import { TableQrBankPage } from './pages/quan-ly/TableQrBankPage';

function ProtectedStaffRoute({
  allowedRole,
  children,
}: {
  allowedRole: StaffRole;
  children: ReactNode;
}) {
  const { staff, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Đang tải...
      </div>
    );
  }

  if (!staff || staff.can_doi_mat_khau) {
    return <Navigate to="/dang-nhap" replace />;
  }

  if (staff.vai_tro !== allowedRole) {
    return <Navigate to={getHomeRouteForRole(staff.vai_tro)} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      {/* Phía khách — Người B (M01–M07) */}
      <Route path="/ban/:maQr" element={<CustomerPlaceholderPage />} />
      <Route path="/" element={<Navigate to="/dang-nhap" replace />} />

      {/* Đăng nhập chung cho nhân viên — Người C (M13) */}
      <Route path="/dang-nhap" element={<LoginPage />} />

      {/* Phía bếp & thu ngân — Người A (M08–M10) */}
      <Route
        path="/bep"
        element={
          <ProtectedStaffRoute allowedRole="bếp">
            <KitchenPlaceholderPage />
          </ProtectedStaffRoute>
        }
      />
      <Route
        path="/thu-ngan"
        element={
          <ProtectedStaffRoute allowedRole="thu ngân">
            <CashierTablesPage />
          </ProtectedStaffRoute>
        }
      />
      <Route
        path="/thu-ngan/ban/:id"
        element={
          <ProtectedStaffRoute allowedRole="thu ngân">
            <CashierTableDetailPage />
          </ProtectedStaffRoute>
        }
      />

      {/* Phía quản lý — Người C (M11, M12, M14) */}
      <Route
        path="/quan-ly"
        element={<Navigate to="/quan-ly/thuc-don" replace />}
      />
      <Route
        path="/quan-ly/thuc-don"
        element={
          <ProtectedStaffRoute allowedRole="quản lý">
            <MenuManagementPage />
          </ProtectedStaffRoute>
        }
      />
      <Route
        path="/quan-ly/ban"
        element={
          <ProtectedStaffRoute allowedRole="quản lý">
            <TableQrBankPage />
          </ProtectedStaffRoute>
        }
      />
      <Route
        path="/quan-ly/nhan-vien"
        element={
          <ProtectedStaffRoute allowedRole="quản lý">
            <StaffManagementPage />
          </ProtectedStaffRoute>
        }
      />
      <Route
        path="/quan-ly/thong-ke"
        element={
          <ProtectedStaffRoute allowedRole="quản lý">
            <StatisticsPage />
          </ProtectedStaffRoute>
        }
      />

      <Route path="*" element={<Navigate to="/dang-nhap" replace />} />
    </Routes>
  );
}
