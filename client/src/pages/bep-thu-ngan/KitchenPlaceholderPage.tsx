import { StaffLayout } from '../../components/layout/StaffLayout';

/**
 * Placeholder M08 — Màn hình bếp (Người A phụ trách: A-07).
 * Đã bọc sẵn StaffLayout (nút Đăng xuất + tên/vai trò) từ phần C.
 */
export function KitchenPlaceholderPage() {
  return (
    <StaffLayout title="M08 — Màn hình bếp">
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-900">Màn hình bếp (M08)</h2>
        <p className="mt-2 text-sm text-slate-500">
          Khu vực dành cho Người A triển khai luồng nhận đơn thời gian thực và đổi trạng thái món
          (A-07).
        </p>
      </div>
    </StaffLayout>
  );
}
