import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Clock,
  LogOut,
  PackageX,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from '../../contexts/auth-context';
import { ApiError } from '../../lib/api';
import {
  fetchBepMon,
  fetchBepThucDon,
  huyMonTrongDon,
  updateMonTinhTrang,
  updateMonTrangThai,
  type BepMonItem,
  type BepThucDonItem,
  type PendingMonItem,
} from '../../lib/bepApi';

type KitchenTab = 'dang-xu-ly' | 'vua-xong';

const UNDO_WINDOW_MS = 10 * 60 * 1000;
const PRESET_CANCEL_REASONS = [
  'Hết nguyên liệu',
  'Khách yêu cầu huỷ',
  'Món tạm ngừng phục vụ',
];

function formatTimeHHmm(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatRemainingUndo(changedAtIso: string, nowMs: number): {
  expired: boolean;
  label: string;
} {
  const changedAt = new Date(changedAtIso).getTime();
  const remainingMs = UNDO_WINDOW_MS - (nowMs - changedAt);
  if (remainingMs <= 0) {
    return { expired: true, label: 'Hết hạn hoàn tác' };
  }
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    expired: false,
    label: `Còn ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
  };
}

export function KitchenPage() {
  const { staff, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<KitchenTab>('dang-xu-ly');
  const [dangXuLy, setDangXuLy] = useState<BepMonItem[]>([]);
  const [vuaXong, setVuaXong] = useState<BepMonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyMtdIds, setBusyMtdIds] = useState<Set<number>>(new Set());

  // Socket.IO connection state
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Toast / banner error or info
  const [toast, setToast] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Live clock for 10-minute undo countdown
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<BepMonItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);

  // Stock ("Hết/Còn món") modal state
  const [stockOpen, setStockOpen] = useState(false);
  const [stockItems, setStockItems] = useState<BepThucDonItem[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockSearch, setStockSearch] = useState('');
  const [stockBusyId, setStockBusyId] = useState<number | null>(null);
  const [pendingAfterOutOfStock, setPendingAfterOutOfStock] = useState<{
    tenMon: string;
    items: PendingMonItem[];
  } | null>(null);
  const [bulkCancelling, setBulkCancelling] = useState(false);

  const showToast = useCallback((type: 'error' | 'success', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Tick every 1s for undo countdown in "Vừa xong"
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const syncAllLists = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [pendingList, doneList] = await Promise.all([
        fetchBepMon('dang-xu-ly'),
        fetchBepMon('vua-xong'),
      ]);
      setDangXuLy(pendingList);
      setVuaXong(doneList);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể tải danh sách món bếp.';
      showToast('error', msg);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  const loadStockList = useCallback(async () => {
    setStockLoading(true);
    try {
      const data = await fetchBepThucDon();
      setStockItems(data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể tải danh sách món.';
      showToast('error', msg);
    } finally {
      setStockLoading(false);
    }
  }, [showToast]);

  // Initial load
  useEffect(() => {
    void syncAllLists(false);
  }, [syncAllLists]);

  // Socket.IO realtime + reconnect recovery (N5)
  useEffect(() => {
    const socket = io({
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    const handleConnectOrReconnect = () => {
      setSocketConnected(true);
      void syncAllLists(true);
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleRealtimeChange = () => {
      void syncAllLists(true);
    };

    const handleMonHet = (payload: { ma_mon: number; tinh_trang: 'Còn' | 'Hết' }) => {
      setStockItems((prev) =>
        prev.map((item) =>
          item.ma_mon === payload.ma_mon ? { ...item, tinh_trang: payload.tinh_trang } : item,
        ),
      );
      void syncAllLists(true);
    };

    socket.on('connect', handleConnectOrReconnect);
    socket.io.on('reconnect', handleConnectOrReconnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    socket.on('don:moi', handleRealtimeChange);
    socket.on('mon:doi_trang_thai', handleRealtimeChange);
    socket.on('mon:het', handleMonHet);

    return () => {
      socket.off('connect', handleConnectOrReconnect);
      socket.io.off('reconnect', handleConnectOrReconnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
      socket.off('don:moi', handleRealtimeChange);
      socket.off('mon:doi_trang_thai', handleRealtimeChange);
      socket.off('mon:het', handleMonHet);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [syncAllLists]);

  const setMtdBusy = (maMtd: number, busy: boolean) => {
    setBusyMtdIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(maMtd);
      else next.delete(maMtd);
      return next;
    });
  };

  const handleChangeStatus = async (item: BepMonItem, target: 'Đang làm' | 'Xong') => {
    setMtdBusy(item.ma_mtd, true);
    try {
      await updateMonTrangThai(item.ma_mtd, target);
      showToast(
        'success',
        target === 'Đang làm'
          ? item.trang_thai === 'Xong'
            ? `Đã hoàn tác "${item.ten_mon}" (${item.ten_ban}) về Đang làm.`
            : `Bắt đầu làm "${item.ten_mon}" (${item.ten_ban}).`
          : `Đã hoàn thành "${item.ten_mon}" (${item.ten_ban}).`,
      );
      await syncAllLists(true);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái món.';
      showToast('error', msg);
      await syncAllLists(true);
    } finally {
      setMtdBusy(item.ma_mtd, false);
    }
  };

  const openCancelModal = (item: BepMonItem) => {
    setCancelTarget(item);
    setCancelReason('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const trimmed = cancelReason.trim();
    if (!trimmed) {
      showToast('error', 'Vui lòng nhập hoặc chọn lý do huỷ.');
      return;
    }

    setCancelSubmitting(true);
    try {
      await huyMonTrongDon(cancelTarget.ma_mtd, trimmed);
      showToast('success', `Đã huỷ "${cancelTarget.ten_mon}" (${cancelTarget.ten_ban}).`);
      setCancelTarget(null);
      setCancelReason('');
      await syncAllLists(true);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể huỷ món.';
      showToast('error', msg);
      await syncAllLists(true);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleOpenStockModal = () => {
    setStockOpen(true);
    setPendingAfterOutOfStock(null);
    void loadStockList();
  };

  const handleToggleStock = async (mon: BepThucDonItem) => {
    const nextStatus = mon.tinh_trang === 'Còn' ? 'Hết' : 'Còn';
    setStockBusyId(mon.ma_mon);
    try {
      const res = await updateMonTinhTrang(mon.ma_mon, nextStatus);
      setStockItems((prev) =>
        prev.map((m) => (m.ma_mon === mon.ma_mon ? { ...m, tinh_trang: res.tinh_trang } : m)),
      );
      showToast('success', `Đã chuyển "${mon.ten_viet}" sang ${res.tinh_trang}.`);
      if (nextStatus === 'Hết' && res.mon_dang_cho.length > 0) {
        setPendingAfterOutOfStock({
          tenMon: mon.ten_viet,
          items: res.mon_dang_cho,
        });
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể cập nhật tình trạng món.';
      showToast('error', msg);
    } finally {
      setStockBusyId(null);
    }
  };

  const handleBulkCancelOutOfStock = async () => {
    if (!pendingAfterOutOfStock || pendingAfterOutOfStock.items.length === 0) return;
    setBulkCancelling(true);
    let successCount = 0;
    try {
      for (const item of pendingAfterOutOfStock.items) {
        try {
          await huyMonTrongDon(item.ma_mtd, 'Hết nguyên liệu');
          successCount += 1;
        } catch {
          // Tiếp tục huỷ các món còn lại nếu một món đã đổi trạng thái
        }
      }
      showToast(
        'success',
        `Đã huỷ ${successCount}/${pendingAfterOutOfStock.items.length} món đang chờ với lý do "Hết nguyên liệu".`,
      );
      setPendingAfterOutOfStock(null);
      await syncAllLists(true);
    } finally {
      setBulkCancelling(false);
    }
  };

  const filteredStock = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    if (!q) return stockItems;
    return stockItems.filter(
      (m) =>
        m.ten_viet.toLowerCase().includes(q) || m.ten_danh_muc.toLowerCase().includes(q),
    );
  }, [stockItems, stockSearch]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Thanh tiêu đề M08 */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
              <ChefHat className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-slate-900">Màn hình bếp</h1>
              <p className="text-xs text-slate-500">{staff?.ho_ten ?? 'Nhân viên bếp'}</p>
            </div>
          </div>

          {/* Chỉ báo trạng thái kết nối Socket */}
          <div
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
              socketConnected
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-amber-50 text-amber-800 ring-1 ring-amber-300'
            }`}
          >
            {socketConnected ? (
              <>
                <Wifi className="h-4 w-4 text-emerald-600" />
                <span>Kết nối: tốt</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4 animate-pulse text-amber-600" />
                <span>Mất kết nối - đang tải lại...</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void syncAllLists(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              title="Tải lại danh sách"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              type="button"
              onClick={handleOpenStockModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600"
            >
              <PackageX className="h-4 w-4" />
              <span>Hết/Còn món</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Hai tab chuyển đổi */}
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('dang-xu-ly')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'dang-xu-ly'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>Đang xử lý</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === 'dang-xu-ly'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-300 text-slate-800'
              }`}
            >
              {dangXuLy.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('vua-xong')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'vua-xong'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>Vừa xong</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                activeTab === 'vua-xong'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-300 text-slate-800'
              }`}
            >
              {vuaXong.length}
            </span>
          </button>
        </div>
      </header>

      {/* Toast thông báo */}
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

      {/* Nội dung chính */}
      <main className="mx-auto max-w-6xl px-4 py-5">
        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Đang tải danh sách món...
          </div>
        ) : activeTab === 'dang-xu-ly' ? (
          dangXuLy.length === 0 ? (
            <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-base font-semibold text-slate-800">
                Hiện không có món nào đang chờ hoặc đang làm
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Đơn mới từ khách sẽ tự động xuất hiện tại đây theo thời gian thực.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {dangXuLy.map((item) => {
                const isBusy = busyMtdIds.has(item.ma_mtd);
                const isCooking = item.trang_thai === 'Đang làm';
                return (
                  <article
                    key={item.ma_mtd}
                    className={`rounded-2xl border-l-4 bg-white p-4 shadow-sm transition ${
                      isCooking
                        ? 'border-l-blue-500 ring-1 ring-blue-100'
                        : item.is_moi
                          ? 'border-l-amber-500 ring-1 ring-amber-200'
                          : 'border-l-slate-300 ring-1 ring-slate-200'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.is_moi && (
                            <span className="rounded-md bg-rose-600 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-white">
                              MỚI
                            </span>
                          )}
                          <span className="rounded-md bg-slate-900 px-2.5 py-0.5 text-sm font-bold text-white">
                            {item.ten_ban}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {formatTimeHHmm(item.thoi_gian_gui)}
                          </span>
                          {isCooking && (
                            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                              (Đang làm)
                            </span>
                          )}
                        </div>

                        <div className="text-lg font-bold text-slate-900">
                          {item.ten_mon}{' '}
                          <span className="text-amber-600">x{item.so_luong}</span>
                        </div>

                        {item.ghi_chu && (
                          <div className="rounded-lg bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-950 ring-1 ring-amber-200">
                            Ghi chú: {item.ghi_chu}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {item.trang_thai === 'Chờ' ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleChangeStatus(item, 'Đang làm')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
                            >
                              <Play className="h-4 w-4" />
                              <span>Bắt đầu</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openCancelModal(item)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Huỷ</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleChangeStatus(item, 'Xong')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Xong</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : vuaXong.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <Clock className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-semibold text-slate-800">
              Chưa có món nào hoàn thành trong 10 phút gần nhất
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {vuaXong.map((item) => {
              const isBusy = busyMtdIds.has(item.ma_mtd);
              const undoInfo = formatRemainingUndo(item.thoi_gian_doi_trang_thai, nowMs);
              return (
                <article
                  key={item.ma_mtd}
                  className="rounded-2xl border-l-4 border-l-emerald-500 bg-white p-4 shadow-sm ring-1 ring-slate-200"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-800 px-2.5 py-0.5 text-sm font-bold text-white">
                          {item.ten_ban}
                        </span>
                        <span className="text-xs text-slate-500">
                          Gửi lúc {formatTimeHHmm(item.thoi_gian_gui)} • Xong lúc{' '}
                          {formatTimeHHmm(item.thoi_gian_doi_trang_thai)}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                            undoInfo.expired
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {undoInfo.label}
                        </span>
                      </div>

                      <div className="text-lg font-bold text-slate-900">
                        {item.ten_mon}{' '}
                        <span className="text-emerald-700">x{item.so_luong}</span>
                      </div>

                      {item.ghi_chu && (
                        <p className="text-sm font-bold text-slate-700">Ghi chú: {item.ghi_chu}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy || undoInfo.expired}
                      onClick={() => void handleChangeStatus(item, 'Đang làm')}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Hoàn tác</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Huỷ món */}
      {cancelTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Huỷ món đang chờ</h2>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              <p className="text-sm text-slate-700">
                Xác nhận huỷ{' '}
                <span className="font-bold">
                  {cancelTarget.ten_mon} x{cancelTarget.so_luong}
                </span>{' '}
                của <span className="font-bold">{cancelTarget.ten_ban}</span>.
              </p>

              <div className="flex flex-wrap gap-2">
                {PRESET_CANCEL_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      cancelReason === preset
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lý do huỷ (bắt buộc, tối đa 255 ký tự)
                </label>
                <textarea
                  rows={3}
                  maxLength={255}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do huỷ món..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={cancelSubmitting || !cancelReason.trim()}
                onClick={() => void handleConfirmCancel()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {cancelSubmitting ? 'Đang huỷ...' : 'Xác nhận huỷ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal quản lý nhanh Hết/Còn món */}
      {stockOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Quản lý nhanh Hết/Còn món</h2>
                <p className="text-xs text-slate-500">
                  Gạt công tắc để báo hết món tức thời cho thực đơn khách và bếp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cảnh báo các món đang Chờ khi vừa báo Hết */}
            {pendingAfterOutOfStock && pendingAfterOutOfStock.items.length > 0 && (
              <div className="border-b border-rose-200 bg-rose-50 px-5 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      Có {pendingAfterOutOfStock.items.length} món &ldquo;
                      {pendingAfterOutOfStock.tenMon}&rdquo; đang Chờ cần huỷ:
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={bulkCancelling}
                    onClick={() => void handleBulkCancelOutOfStock()}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {bulkCancelling
                      ? 'Đang huỷ...'
                      : 'Huỷ tất cả (Lý do: Hết nguyên liệu)'}
                  </button>
                </div>
                <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-rose-900">
                  {pendingAfterOutOfStock.items.map((p) => (
                    <li
                      key={p.ma_mtd}
                      className="flex items-center justify-between rounded-md bg-white/80 px-2.5 py-1"
                    >
                      <span>
                        <strong>{p.ten_ban}</strong> — SL: x{p.so_luong}
                        {p.ghi_chu ? ` (${p.ghi_chu})` : ''}
                      </span>
                      <span className="text-slate-500">{formatTimeHHmm(p.thoi_gian_gui)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-b border-slate-100 px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={stockSearch}
                  onChange={(e) => setStockSearch(e.target.value)}
                  placeholder="Tìm tên món hoặc danh mục..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3">
              {stockLoading ? (
                <p className="py-8 text-center text-sm text-slate-500">Đang tải thực đơn...</p>
              ) : filteredStock.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Không tìm thấy món phù hợp.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredStock.map((mon) => {
                    const isAvailable = mon.tinh_trang === 'Còn';
                    const isBusy = stockBusyId === mon.ma_mon;
                    return (
                      <div
                        key={mon.ma_mon}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{mon.ten_viet}</p>
                          <p className="text-xs text-slate-500">{mon.ten_danh_muc}</p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isAvailable}
                          disabled={isBusy}
                          onClick={() => void handleToggleStock(mon)}
                          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                            isAvailable
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              isAvailable ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                          <span>{isAvailable ? 'Còn' : 'Hết'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
