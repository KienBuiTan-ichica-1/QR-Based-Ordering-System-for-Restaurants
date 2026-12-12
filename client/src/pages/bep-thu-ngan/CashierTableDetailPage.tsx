import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Receipt,
  RefreshCw,
  RotateCcw,
  Repeat,
  X,
  XCircle,
} from 'lucide-react';
import { ApiError, formatVnd } from '../../lib/api';
import {
  doiHinhThucThanhToan,
  fetchDanhSachBan,
  fetchDonCuaPhien,
  fetchHoaDonCuaBan,
  huyMonTrongDon,
  moLaiPhien,
  xacNhanThanhToan,
  type BanHoaDonDetail,
  type DonOfPhienItem,
  type MonTrongDonItem,
  type ThuNganBanItem,
} from '../../lib/thuNganApi';

const PRESET_CANCEL_REASONS = ['Khách yêu cầu huỷ', 'Hết nguyên liệu', 'Đặt nhầm món'];

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  });
}

function statusBadgeClass(status: MonTrongDonItem['trang_thai']): string {
  switch (status) {
    case 'Chờ':
      return 'bg-amber-100 text-amber-800';
    case 'Đang làm':
      return 'bg-blue-100 text-blue-800';
    case 'Xong':
      return 'bg-emerald-100 text-emerald-800';
    case 'Huỷ':
      return 'bg-rose-100 text-rose-700';
  }
}

export function CashierTableDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const maBan = Number(id);
  const modeParam = searchParams.get('mode');
  const phienParam = searchParams.get('phien');

  const [banInfo, setBanInfo] = useState<ThuNganBanItem | null>(null);
  const [mode, setMode] = useState<'don' | 'hoa-don'>(
    modeParam === 'hoa-don' ? 'hoa-don' : 'don',
  );
  const [donList, setDonList] = useState<DonOfPhienItem[]>([]);
  const [hoaDon, setHoaDon] = useState<BanHoaDonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Huỷ món (Mode 1)
  const [cancelTarget, setCancelTarget] = useState<MonTrongDonItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  // Thao tác hoá đơn (Mode 2)
  const [changingMethod, setChangingMethod] = useState(false);
  const [confirmPayOpen, setConfirmPayOpen] = useState(false);
  const [confirmingPay, setConfirmingPay] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenWarningChecked, setReopenWarningChecked] = useState(false);
  const [reopening, setReopening] = useState(false);

  const showToast = useCallback((type: 'error' | 'success', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadDetail = useCallback(async () => {
    if (!Number.isFinite(maBan) || maBan <= 0) return;
    setLoading(true);
    try {
      const allTables = await fetchDanhSachBan();
      const found = allTables.find((t) => t.ma_ban === maBan) ?? null;
      setBanInfo(found);

      const resolvedMode: 'don' | 'hoa-don' =
        modeParam === 'hoa-don'
          ? 'hoa-don'
          : modeParam === 'don'
            ? 'don'
            : found?.trang_thai === 'Chờ thanh toán'
              ? 'hoa-don'
              : 'don';
      setMode(resolvedMode);

      if (resolvedMode === 'hoa-don') {
        const hd = await fetchHoaDonCuaBan(maBan);
        setHoaDon(hd);
      } else {
        const maPhien = phienParam ? Number(phienParam) : found?.ma_phien;
        if (maPhien) {
          const orders = await fetchDonCuaPhien(maPhien);
          setDonList(orders);
        } else {
          setDonList([]);
        }
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể tải chi tiết bàn.';
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  }, [maBan, modeParam, phienParam, showToast]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleConfirmCancelItem = async () => {
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    if (!reason) {
      showToast('error', 'Vui lòng nhập lý do huỷ món.');
      return;
    }

    setCancelSubmitting(true);
    try {
      await huyMonTrongDon(cancelTarget.ma_mtd, reason);
      showToast('success', `Đã huỷ "${cancelTarget.ten_mon}".`);
      setCancelTarget(null);
      setCancelReason('');
      await loadDetail();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể huỷ món.';
      showToast('error', msg);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleTogglePaymentMethod = async () => {
    if (!hoaDon) return;
    const nextMethod = hoaDon.hinh_thuc_tt === 'Chuyển khoản' ? 'Tiền mặt' : 'Chuyển khoản';
    setChangingMethod(true);
    try {
      await doiHinhThucThanhToan(hoaDon.ma_hoa_don, nextMethod);
      showToast('success', `Đã đổi hình thức thanh toán sang ${nextMethod}.`);
      await loadDetail();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể đổi hình thức thanh toán.';
      showToast('error', msg);
    } finally {
      setChangingMethod(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!hoaDon) return;
    setConfirmingPay(true);
    try {
      await xacNhanThanhToan(hoaDon.ma_hoa_don);
      navigate('/thu-ngan', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể xác nhận thanh toán.';
      showToast('error', msg);
      setConfirmPayOpen(false);
      await loadDetail();
    } finally {
      setConfirmingPay(false);
    }
  };

  const handleConfirmReopen = async () => {
    if (!hoaDon) return;
    if (hoaDon.da_bao_da_chuyen_khoan && !reopenWarningChecked) {
      showToast('error', 'Vui lòng đánh dấu xác nhận cảnh báo trước khi mở lại phiên.');
      return;
    }
    setReopening(true);
    try {
      await moLaiPhien(hoaDon.ma_phien, hoaDon.da_bao_da_chuyen_khoan ? true : false);
      navigate('/thu-ngan', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể mở lại phiên.';
      showToast('error', msg);
      setReopenOpen(false);
    } finally {
      setReopening(false);
    }
  };

  const orderSubtotal = useMemo(() => {
    return donList.reduce((acc, don) => {
      const sumDon = don.mon_trong_don.reduce((s, m) => {
        if (m.trang_thai === 'Huỷ') return s;
        return s + m.so_luong * Number(m.don_gia_luc_dat);
      }, 0);
      return acc + sumDon;
    }, 0);
  }, [donList]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Header M10 */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/thu-ngan')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại</span>
            </button>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {banInfo?.ten_ban ?? `Bàn #${maBan}`} —{' '}
                {mode === 'hoa-don' ? 'Hoá đơn của bàn' : 'Đơn của bàn'}
              </h1>
              {banInfo?.ma_truy_cap && mode === 'don' && (
                <p className="text-xs text-slate-500">
                  Mã truy cập: <strong className="font-mono">{banInfo.ma_truy_cap}</strong>
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadDetail()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-5">
        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Đang tải dữ liệu...
          </div>
        ) : mode === 'don' ? (
          /* ================================================================
             CHẾ ĐỘ 1: ĐƠN CỦA BÀN (Đang phục vụ)
             ================================================================ */
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 shadow-sm">
              <div className="flex items-center gap-2 text-slate-800">
                <ClipboardList className="h-5 w-5 text-blue-600" />
                <span className="font-bold">Tổng số đơn: {donList.length}</span>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Tạm tính (không gồm món huỷ)</p>
                <p className="text-xl font-extrabold text-blue-700">{formatVnd(orderSubtotal)}</p>
              </div>
            </div>

            {donList.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
                Bàn chưa có đơn gọi món nào.
              </div>
            ) : (
              donList.map((don, index) => (
                <section
                  key={don.ma_don}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
                    <span className="text-sm font-bold text-slate-900">
                      Đơn #{index + 1} (Mã đơn: {don.ma_don})
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDateTime(don.thoi_gian_gui)}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {don.mon_trong_don.map((item) => {
                      const isCancelled = item.trang_thai === 'Huỷ';
                      return (
                        <div
                          key={item.ma_mtd}
                          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 ${
                            isCancelled ? 'bg-rose-50/40' : ''
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-base font-bold ${
                                  isCancelled ? 'text-slate-400 line-through' : 'text-slate-900'
                                }`}
                              >
                                {item.ten_mon} x{item.so_luong}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(item.trang_thai)}`}
                              >
                                {item.trang_thai}
                              </span>
                            </div>

                            <p className="text-xs text-slate-500">
                              Đơn giá lúc đặt: {formatVnd(Number(item.don_gia_luc_dat))}
                            </p>

                            {item.ghi_chu && (
                              <p className="text-xs font-semibold text-amber-800">
                                Ghi chú: {item.ghi_chu}
                              </p>
                            )}

                            {isCancelled && item.ly_do_huy && (
                              <p className="text-xs font-semibold text-rose-700">
                                Lý do huỷ: {item.ly_do_huy}
                              </p>
                            )}
                          </div>

                          {item.trang_thai === 'Chờ' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelTarget(item);
                                setCancelReason('');
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Huỷ</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        ) : !hoaDon ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Bàn hiện chưa có hoá đơn Chờ thanh toán.
          </div>
        ) : (
          /* ================================================================
             CHẾ ĐỘ 2: HOÁ ĐƠN CỦA BÀN (Chờ thanh toán)
             ================================================================ */
          <div className="space-y-4">
            {/* Thông tin chung hoá đơn */}
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-amber-600" />
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Hoá đơn HD{hoaDon.ma_hoa_don}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Tạo lúc: {formatDateTime(hoaDon.thoi_gian)} • {hoaDon.ten_ban}
                  </p>
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  {hoaDon.trang_thai}
                </span>
              </div>

              {/* Bảng chi tiết món */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-3">Món ăn</th>
                      <th className="px-3 py-2 text-center">SL</th>
                      <th className="px-3 py-2 text-right">Đơn giá</th>
                      <th className="py-2 pl-3 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hoaDon.mon_trong_don.map((item) => {
                      const isCancelled = item.trang_thai === 'Huỷ';
                      const lineTotal = isCancelled
                        ? 0
                        : item.so_luong * Number(item.don_gia_luc_dat);
                      return (
                        <tr key={item.ma_mtd} className={isCancelled ? 'bg-rose-50/40' : ''}>
                          <td className="py-2.5 pr-3">
                            <p
                              className={`font-semibold ${
                                isCancelled ? 'text-slate-400 line-through' : 'text-slate-900'
                              }`}
                            >
                              {item.ten_mon}
                            </p>
                            {item.ghi_chu && (
                              <p className="text-xs text-slate-500">Ghi chú: {item.ghi_chu}</p>
                            )}
                            {isCancelled && (
                              <p className="text-xs font-semibold text-rose-600">
                                Đã huỷ{item.ly_do_huy ? ` — ${item.ly_do_huy}` : ''}
                              </p>
                            )}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-center ${
                              isCancelled ? 'text-slate-400 line-through' : 'font-semibold'
                            }`}
                          >
                            {item.so_luong}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right ${
                              isCancelled ? 'text-slate-400 line-through' : ''
                            }`}
                          >
                            {formatVnd(Number(item.don_gia_luc_dat))}
                          </td>
                          <td
                            className={`py-2.5 pl-3 text-right font-bold ${
                              isCancelled ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            {formatVnd(lineTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Tổng cộng */}
              <div className="mt-4 flex items-center justify-between border-t-2 border-slate-200 pt-4">
                <span className="text-base font-bold text-slate-700">Tổng cộng</span>
                <span className="text-2xl font-black text-emerald-700">
                  {formatVnd(hoaDon.tong_tien)}
                </span>
              </div>
            </section>

            {/* Hình thức thanh toán & Snapshot ngân hàng */}
            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Hình thức thanh toán
                  </p>
                  <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                    {hoaDon.hinh_thuc_tt === 'Chuyển khoản' ? (
                      <CreditCard className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Banknote className="h-5 w-5 text-emerald-600" />
                    )}
                    <span>{hoaDon.hinh_thuc_tt ?? 'Chưa chọn'}</span>
                  </div>
                  {hoaDon.hinh_thuc_khach_chon &&
                    hoaDon.hinh_thuc_tt &&
                    hoaDon.hinh_thuc_khach_chon !== hoaDon.hinh_thuc_tt && (
                      <p className="text-xs text-amber-700">
                        (Khách chọn ban đầu: {hoaDon.hinh_thuc_khach_chon} — thu ngân đã đổi)
                      </p>
                    )}
                </div>

                <button
                  type="button"
                  disabled={changingMethod}
                  onClick={() => void handleTogglePaymentMethod()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Repeat className="h-4 w-4" />
                  <span>{changingMethod ? 'Đang đổi...' : 'Đổi'}</span>
                </button>
              </div>

              {/* Thông tin tài khoản snapshot nếu Chuyển khoản */}
              {hoaDon.hinh_thuc_tt === 'Chuyển khoản' && hoaDon.snapshot_so_tai_khoan && (
                <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-950 ring-1 ring-blue-100">
                  <div className="mb-1.5 flex items-center gap-2 font-bold text-blue-800">
                    <Building2 className="h-4 w-4" />
                    <span>Tài khoản nhận tiền (snapshot lúc chốt đơn)</span>
                  </div>
                  <p>
                    Ngân hàng: <strong>{hoaDon.snapshot_ngan_hang}</strong>
                  </p>
                  <p>
                    Số tài khoản:{' '}
                    <strong className="font-mono">{hoaDon.snapshot_so_tai_khoan}</strong>
                  </p>
                  <p>
                    Chủ tài khoản: <strong>{hoaDon.snapshot_ten_chu}</strong>
                  </p>
                  <p>
                    Nội dung CK: <strong className="font-mono">HD{hoaDon.ma_hoa_don}</strong>
                  </p>
                </div>
              )}

              {/* Dòng thời gian khách báo chuyển khoản */}
              {hoaDon.da_bao_da_chuyen_khoan && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800 ring-1 ring-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Khách đã bấm &ldquo;Tôi đã chuyển khoản&rdquo; lúc{' '}
                    {formatDateTime(hoaDon.thoi_gian_bao_chuyen_khoan)}
                  </span>
                </div>
              )}

              {/* Các nút hành động cuối */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setReopenWarningChecked(false);
                    setReopenOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Mở lại phiên</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmPayOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Xác nhận đã nhận tiền</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Modal Huỷ món đang Chờ (Mode 1) */}
      {cancelTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Huỷ món đang chờ</h2>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <p className="text-sm text-slate-700">
                Huỷ{' '}
                <strong>
                  {cancelTarget.ten_mon} x{cancelTarget.so_luong}
                </strong>
              </p>
              <div className="flex flex-wrap gap-2">
                {PRESET_CANCEL_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      cancelReason === preset
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                maxLength={255}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Nhập lý do huỷ..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={cancelSubmitting || !cancelReason.trim()}
                onClick={() => void handleConfirmCancelItem()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {cancelSubmitting ? 'Đang huỷ...' : 'Xác nhận huỷ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal xác nhận đã nhận tiền */}
      {confirmPayOpen && hoaDon && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">
              Xác nhận thanh toán HD{hoaDon.ma_hoa_don}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Xác nhận đã nhận đủ{' '}
              <strong className="text-emerald-700">{formatVnd(hoaDon.tong_tien)}</strong> bằng{' '}
              <strong>{hoaDon.hinh_thuc_tt ?? 'Tiền mặt'}</strong>? Phiên bàn sẽ đóng và bàn chuyển
              về trạng thái <strong>Trống</strong>.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPayOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Huỷ
              </button>
              <button
                type="button"
                disabled={confirmingPay}
                onClick={() => void handleConfirmPayment()}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {confirmingPay ? 'Đang xử lý...' : 'Xác nhận đã nhận tiền'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Mở lại phiên (cảnh báo đỏ bắt buộc tick nếu khách đã báo chuyển khoản - D8) */}
      {reopenOpen && hoaDon && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4">
          <div
            className={`w-full max-w-md rounded-2xl bg-white p-5 shadow-xl ${
              hoaDon.da_bao_da_chuyen_khoan ? 'ring-2 ring-rose-500' : ''
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`h-5 w-5 ${
                  hoaDon.da_bao_da_chuyen_khoan ? 'text-rose-600' : 'text-amber-600'
                }`}
              />
              <h2
                className={`text-base font-bold ${
                  hoaDon.da_bao_da_chuyen_khoan ? 'text-rose-700' : 'text-slate-900'
                }`}
              >
                {hoaDon.da_bao_da_chuyen_khoan
                  ? 'CẢNH BÁO: Khách đã báo chuyển khoản!'
                  : 'Xác nhận mở lại phiên'}
              </h2>
            </div>

            {hoaDon.da_bao_da_chuyen_khoan ? (
              <div className="mt-3 space-y-3">
                <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
                  Khách hàng đã bấm <strong>&ldquo;Tôi đã chuyển khoản&rdquo;</strong> lúc{' '}
                  <strong>{formatDateTime(hoaDon.thoi_gian_bao_chuyen_khoan)}</strong>. Mở lại phiên
                  sẽ chuyển hoá đơn HD{hoaDon.ma_hoa_don} sang <strong>Đã huỷ</strong>. Vui lòng
                  kiểm tra kỹ sao kê ngân hàng trước khi tiếp tục!
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={reopenWarningChecked}
                    onChange={(e) => setReopenWarningChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-rose-400 text-rose-600 focus:ring-rose-500"
                  />
                  <span>
                    Tôi đã kiểm tra và xác nhận muốn huỷ hoá đơn tạm để mở lại phiên cho khách gọi
                    thêm món.
                  </span>
                </label>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                Hoá đơn tạm <strong>HD{hoaDon.ma_hoa_don}</strong> sẽ chuyển sang{' '}
                <strong>Đã huỷ</strong>, bàn và phiên sẽ quay về trạng thái{' '}
                <strong>Đang phục vụ</strong> để khách có thể gọi thêm món.
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReopenOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={reopening || (hoaDon.da_bao_da_chuyen_khoan && !reopenWarningChecked)}
                onClick={() => void handleConfirmReopen()}
                className={`rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50 ${
                  hoaDon.da_bao_da_chuyen_khoan
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-500 hover:bg-amber-600'
                }`}
              >
                {reopening ? 'Đang mở lại...' : 'Xác nhận mở lại phiên'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
