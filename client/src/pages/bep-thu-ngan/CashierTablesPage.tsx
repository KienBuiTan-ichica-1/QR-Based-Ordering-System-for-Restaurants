import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  KeyRound,
  LogOut,
  PlusCircle,
  Receipt,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useAuth } from '../../contexts/auth-context';
import { ApiError } from '../../lib/api';
import {
  capMaMoi,
  fetchDanhSachBan,
  moBan,
  type ThuNganBanItem,
  type TrangThaiBan,
} from '../../lib/thuNganApi';

type FilterStatus = 'ALL' | TrangThaiBan;

export function CashierTablesPage() {
  const { staff, logout } = useAuth();
  const navigate = useNavigate();

  const [tables, setTables] = useState<ThuNganBanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [socketConnected, setSocketConnected] = useState(false);
  const [busyBanId, setBusyBanId] = useState<number | null>(null);

  // Toast
  const [toast, setToast] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  // Popup hiển thị mã truy cập 6 chữ số lớn, rõ
  const [accessCodeModal, setAccessCodeModal] = useState<{
    tenBan: string;
    maTruyCap: string;
    title: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Hộp thoại xác nhận Cấp mã mới
  const [reissueTarget, setReissueTarget] = useState<ThuNganBanItem | null>(null);
  const [reissuing, setReissuing] = useState(false);

  const showToast = useCallback((type: 'error' | 'success', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadTables = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await fetchDanhSachBan();
        setTables(data);
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Không thể tải danh sách bàn.';
        showToast('error', msg);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void loadTables(false);
  }, [loadTables]);

  // Socket.IO phòng `thu_ngan` — lắng nghe `ban:doi_trang_thai` & tự tải lại khi reconnect
  useEffect(() => {
    const socket = io({
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    const handleConnectOrReconnect = () => {
      setSocketConnected(true);
      void loadTables(true);
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleTableChanged = () => {
      void loadTables(true);
    };

    socket.on('connect', handleConnectOrReconnect);
    socket.io.on('reconnect', handleConnectOrReconnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    socket.on('ban:doi_trang_thai', handleTableChanged);

    return () => {
      socket.off('connect', handleConnectOrReconnect);
      socket.io.off('reconnect', handleConnectOrReconnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
      socket.off('ban:doi_trang_thai', handleTableChanged);
      socket.disconnect();
    };
  }, [loadTables]);

  const handleOpenTable = async (ban: ThuNganBanItem) => {
    setBusyBanId(ban.ma_ban);
    try {
      const res = await moBan(ban.ma_ban);
      setCopiedCode(false);
      setAccessCodeModal({
        tenBan: ban.ten_ban,
        maTruyCap: res.ma_truy_cap,
        title: `Đã mở ${ban.ten_ban}`,
      });
      await loadTables(true);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể mở bàn.';
      showToast('error', msg);
      await loadTables(true);
    } finally {
      setBusyBanId(null);
    }
  };

  const handleConfirmReissueCode = async () => {
    if (!reissueTarget?.ma_phien) return;
    setReissuing(true);
    try {
      const res = await capMaMoi(reissueTarget.ma_phien);
      const tenBan = reissueTarget.ten_ban;
      setReissueTarget(null);
      setCopiedCode(false);
      setAccessCodeModal({
        tenBan,
        maTruyCap: res.ma_truy_cap,
        title: `Đã cấp mã mới cho ${tenBan}`,
      });
      await loadTables(true);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Không thể cấp mã truy cập mới.';
      showToast('error', msg);
    } finally {
      setReissuing(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('error', 'Không thể sao chép mã.');
    }
  };

  const counts = useMemo(() => {
    return {
      ALL: tables.length,
      Trống: tables.filter((t) => t.trang_thai === 'Trống').length,
      'Đang phục vụ': tables.filter((t) => t.trang_thai === 'Đang phục vụ').length,
      'Chờ thanh toán': tables.filter((t) => t.trang_thai === 'Chờ thanh toán').length,
    };
  }, [tables]);

  const filteredTables = useMemo(() => {
    if (filterStatus === 'ALL') return tables;
    return tables.filter((t) => t.trang_thai === filterStatus);
  }, [tables, filterStatus]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Thanh tiêu đề M09 */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-slate-900">
                Thu ngân — Danh sách bàn
              </h1>
              <p className="text-xs text-slate-500">{staff?.ho_ten ?? 'Thu ngân'}</p>
            </div>
          </div>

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
              onClick={() => void loadTables(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Thanh lọc nhanh theo trạng thái */}
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pb-3">
          {(
            [
              { key: 'ALL', label: 'Tất cả', count: counts.ALL },
              { key: 'Trống', label: 'Trống', count: counts['Trống'] },
              { key: 'Đang phục vụ', label: 'Đang phục vụ', count: counts['Đang phục vụ'] },
              { key: 'Chờ thanh toán', label: 'Chờ thanh toán', count: counts['Chờ thanh toán'] },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilterStatus(item.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                filterStatus === item.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  filterStatus === item.key
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-300 text-slate-800'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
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

      {/* Lưới danh sách bàn */}
      <main className="mx-auto max-w-7xl px-4 py-5">
        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Đang tải danh sách bàn...
          </div>
        ) : filteredTables.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
            Không có bàn nào ở trạng thái đã chọn.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTables.map((ban) => {
              const isBusy = busyBanId === ban.ma_ban;

              const cardStyle =
                ban.trang_thai === 'Trống'
                  ? 'border-t-emerald-500 bg-white'
                  : ban.trang_thai === 'Đang phục vụ'
                    ? 'border-t-blue-600 bg-white'
                    : ban.trang_thai === 'Chờ thanh toán'
                      ? 'border-t-amber-500 bg-amber-50/40 ring-1 ring-amber-200'
                      : 'border-t-slate-400 bg-slate-50 opacity-75';

              const badgeStyle =
                ban.trang_thai === 'Trống'
                  ? 'bg-emerald-100 text-emerald-800'
                  : ban.trang_thai === 'Đang phục vụ'
                    ? 'bg-blue-100 text-blue-800'
                    : ban.trang_thai === 'Chờ thanh toán'
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-200 text-slate-600';

              const paymentLabel = ban.hinh_thuc_tt || ban.hinh_thuc_khach_chon;

              return (
                <article
                  key={ban.ma_ban}
                  className={`flex flex-col justify-between rounded-2xl border-t-4 p-5 shadow-sm transition ${cardStyle}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-xl font-extrabold text-slate-900">{ban.ten_ban}</h2>
                        <p className="text-xs font-medium text-slate-500">{ban.khu_vuc}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeStyle}`}>
                        {ban.trang_thai}
                      </span>
                    </div>

                    {/* Thông tin bàn Đang phục vụ */}
                    {ban.trang_thai === 'Đang phục vụ' && (
                      <div className="flex items-center justify-between rounded-xl bg-blue-50 px-3.5 py-2.5 ring-1 ring-blue-100">
                        <span className="text-xs font-semibold text-blue-800">Mã truy cập:</span>
                        <span className="font-mono text-lg font-extrabold tracking-widest text-blue-950">
                          {ban.ma_truy_cap ?? '------'}
                        </span>
                      </div>
                    )}

                    {/* Thông tin bàn Chờ thanh toán */}
                    {ban.trang_thai === 'Chờ thanh toán' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                          {paymentLabel === 'Chuyển khoản' ? (
                            <CreditCard className="h-4 w-4 text-blue-600" />
                          ) : (
                            <Banknote className="h-4 w-4 text-emerald-600" />
                          )}
                          <span>
                            Hình thức:{' '}
                            <strong className="text-slate-950">
                              {paymentLabel ?? 'Khách chưa chọn'}
                            </strong>
                          </span>
                        </div>

                        {ban.da_bao_da_chuyen_khoan && (
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow-sm">
                            <BellRing className="h-3.5 w-3.5 animate-bounce" />
                            <span>Khách báo đã chuyển</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Nút thao tác theo trạng thái */}
                  <div className="mt-5 flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                    {ban.trang_thai === 'Trống' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleOpenTable(ban)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <PlusCircle className="h-4 w-4" />
                        <span>{isBusy ? 'Đang mở...' : 'Mở bàn'}</span>
                      </button>
                    )}

                    {ban.trang_thai === 'Đang phục vụ' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/thu-ngan/ban/${ban.ma_ban}?mode=don${ban.ma_phien ? `&phien=${ban.ma_phien}` : ''}`,
                            )
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
                        >
                          <ClipboardList className="h-4 w-4" />
                          <span>Xem đơn</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReissueTarget(ban)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <KeyRound className="h-4 w-4" />
                          <span>Cấp mã mới</span>
                        </button>
                      </>
                    )}

                    {ban.trang_thai === 'Chờ thanh toán' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/thu-ngan/ban/${ban.ma_ban}?mode=hoa-don`)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-600"
                      >
                        <Receipt className="h-4 w-4" />
                        <span>Xem hoá đơn</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Popup hiển thị mã truy cập 6 chữ số to, rõ để thu ngân đọc cho khách */}
      {accessCodeModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAccessCodeModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{accessCodeModal.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              Đọc mã truy cập 6 chữ số dưới đây cho khách tại{' '}
              <strong>{accessCodeModal.tenBan}</strong>:
            </p>

            <div className="my-5 rounded-2xl bg-slate-900 py-6 font-mono text-5xl font-black tracking-[0.25em] text-amber-400 shadow-inner">
              {accessCodeModal.maTruyCap}
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleCopyCode(accessCodeModal.maTruyCap)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-4 w-4" />
                <span>{copiedCode ? 'Đã sao chép!' : 'Sao chép mã'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAccessCodeModal(null)}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận Cấp mã mới (A4) */}
      {reissueTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-bold text-slate-900">
                Xác nhận cấp mã mới — {reissueTarget.ten_ban}
              </h2>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Mã cũ (<strong className="font-mono">{reissueTarget.ma_truy_cap}</strong>) và toàn bộ
              phiên gọi món hiện tại của các thiết bị đang ở bàn này sẽ bị{' '}
              <strong className="text-rose-600">thu hồi ngay lập tức</strong>. Khách sẽ cần nhập mã
              mới để tiếp tục gọi món.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReissueTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Huỷ
              </button>
              <button
                type="button"
                disabled={reissuing}
                onClick={() => void handleConfirmReissueCode()}
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                {reissuing ? 'Đang cấp...' : 'Xác nhận cấp mã mới'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
