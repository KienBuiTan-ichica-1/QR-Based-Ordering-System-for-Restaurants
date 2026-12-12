import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { getHomeRouteForRole, useAuth, type StaffRole } from './contexts/auth-context';
import { CashierTableDetailPage } from './pages/bep-thu-ngan/CashierTableDetailPage';
import { CashierTablesPage } from './pages/bep-thu-ngan/CashierTablesPage';
import { KitchenPage } from './pages/bep-thu-ngan/KitchenPage';
import { KhachLayout } from './pages/khach/KhachLayout';
import { KhachThuNghiemPage } from './pages/khach/KhachThuNghiemPage';
import { M01ThucDonPage } from './pages/khach/M01ThucDonPage';
import { M02NhapMaPage } from './pages/khach/M02NhapMaPage';
import { M03GioHangPage } from './pages/khach/M03GioHangPage';
import { M04GoiYMonPage } from './pages/khach/M04GoiYMonPage';
import { M05HoiDapPage } from './pages/khach/M05HoiDapPage';
import { M06DonCuaBanPage } from './pages/khach/M06DonCuaBanPage';
import { M07ThanhToanPage } from './pages/khach/M07ThanhToanPage';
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
      <Route path="/ban/:maQr" element={<KhachLayout />}>
        <Route index element={<M01ThucDonPage />} />
        <Route path="nhap-ma" element={<M02NhapMaPage />} />
        <Route path="gio-hang" element={<M03GioHangPage />} />
        <Route path="goi-y" element={<M04GoiYMonPage />} />
        <Route path="hoi-dap/:maMon" element={<M05HoiDapPage />} />
        <Route path="don" element={<M06DonCuaBanPage />} />
        <Route path="thanh-toan/:maHoaDon" element={<M07ThanhToanPage />} />
      </Route>
      {/* Trang thử nghiệm thay cho việc quét QR (chỉ khi phát triển) */}
      {import.meta.env.DEV && <Route path="/thu-khach" element={<KhachThuNghiemPage />} />}
      <Route path="/" element={<Navigate to="/dang-nhap" replace />} />

      {/* Đăng nhập chung cho nhân viên — Người C (M13) */}
      <Route path="/dang-nhap" element={<LoginPage />} />

      {/* Phía bếp & thu ngân — Người A (M08–M10) */}
      <Route
        path="/bep"
        element={
          <ProtectedStaffRoute allowedRole="bếp">
            <KitchenPage />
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
