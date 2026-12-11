import { StaffLayout } from '../../components/layout/StaffLayout';

/**
 * Placeholder M09 & M10 — Màn hình thu ngân (Người A phụ trách: A-08).
 * Đã bọc sẵn StaffLayout (nút Đăng xuất + tên/vai trò) từ phần C.
 */
export function CashierPlaceholderPage() {
  return (
    <StaffLayout title="M09 & M10 — Thu ngân">
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <h2 className="text-lg font-semibold text-slate-900">
          Danh sách bàn & Hoá đơn (M09 / M10)
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Khu vực dành cho Người A triển khai mở bàn, cấp mã 6 số, xem đơn, chốt/xác nhận thanh toán
          (A-08).
        </p>
      </div>
    </StaffLayout>
  );
}
