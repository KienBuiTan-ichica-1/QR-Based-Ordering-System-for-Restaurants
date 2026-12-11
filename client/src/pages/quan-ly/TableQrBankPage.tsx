import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  Landmark,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { StaffLayout } from '../../components/layout/StaffLayout';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Modal } from '../../components/ui/Modal';
import { ApiError, apiRequest } from '../../lib/api';
import { VIETQR_BANKS } from '../../lib/banks';

interface TableItem {
  ma_ban: number;
  ten_ban: string;
  khu_vuc: string;
  trang_thai: 'Trống' | 'Đang phục vụ' | 'Chờ thanh toán' | 'Ngừng sử dụng';
  ma_qr: string | null;
  qr_url: string | null;
  da_co_hoa_don: boolean;
}

interface ReceivingBankAccount {
  ma_tai_khoan: number;
  ngan_hang: string;
  so_tai_khoan: string;
  ten_chu_tai_khoan: string;
}

function getStatusTone(status: TableItem['trang_thai']) {
  switch (status) {
    case 'Trống':
      return 'green' as const;
    case 'Đang phục vụ':
      return 'blue' as const;
    case 'Chờ thanh toán':
      return 'amber' as const;
    case 'Ngừng sử dụng':
      return 'slate' as const;
  }
}

/**
 * M12 — Quản lý - Bàn, QR và tài khoản nhận tiền (U013, A1, A2, E3, E4)
 */
export function TableQrBankPage() {
  const [tables, setTables] = useState<TableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal bàn
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableItem | null>(null);
  const [tenBan, setTenBan] = useState('');
  const [khuVuc, setKhuVuc] = useState('');
  const [savingTable, setSavingTable] = useState(false);

  // Modal xem QR
  const [previewQrTable, setPreviewQrTable] = useState<TableItem | null>(null);

  // Form tài khoản nhận tiền
  const [nganHang, setNganHang] = useState<string>(VIETQR_BANKS[0]);
  const [soTaiKhoan, setSoTaiKhoan] = useState('');
  const [tenChuTaiKhoan, setTenChuTaiKhoan] = useState('');
  const [savingBank, setSavingBank] = useState(false);

  // Hộp thoại xác nhận xoá bàn / tạo lại QR
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    danger: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tableRes, bankRes] = await Promise.all([
        apiRequest<{ items: TableItem[] }>('/api/quan-ly/ban'),
        apiRequest<{ tai_khoan: ReceivingBankAccount | null }>('/api/quan-ly/tai-khoan-nhan-tien'),
      ]);
      setTables(tableRes.items);
      if (bankRes.tai_khoan) {
        setNganHang(bankRes.tai_khoan.ngan_hang);
        setSoTaiKhoan(bankRes.tai_khoan.so_tai_khoan);
        setTenChuTaiKhoan(bankRes.tai_khoan.ten_chu_tai_khoan);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể tải danh sách bàn.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateTable = () => {
    setEditingTable(null);
    setTenBan('');
    setKhuVuc('');
    setTableModalOpen(true);
  };

  const openEditTable = (table: TableItem) => {
    setEditingTable(table);
    setTenBan(table.ten_ban);
    setKhuVuc(table.khu_vuc);
    setTableModalOpen(true);
  };

  const handleSaveTable = async (e: FormEvent) => {
    e.preventDefault();
    setSavingTable(true);
    setNotice(null);
    try {
      if (editingTable) {
        await apiRequest(`/api/quan-ly/ban/${editingTable.ma_ban}`, {
          method: 'PUT',
          body: { ten_ban: tenBan, khu_vuc: khuVuc },
        });
      } else {
        await apiRequest('/api/quan-ly/ban', {
          method: 'POST',
          body: { ten_ban: tenBan, khu_vuc: khuVuc },
        });
      }
      setTableModalOpen(false);
      setNotice({
        type: 'success',
        text: editingTable ? 'Đã cập nhật thông tin bàn.' : 'Đã thêm bàn mới kèm mã QR.',
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể lưu bàn.',
      });
    } finally {
      setSavingTable(false);
    }
  };

  const handleDeleteTable = (table: TableItem) => {
    const confirmText = table.da_co_hoa_don
      ? `Bàn "${table.ten_ban}" đã từng có hoá đơn. Xác nhận chuyển bàn sang trạng thái Ngừng sử dụng?`
      : `Bạn chắc chắn muốn xoá hẳn bàn "${table.ten_ban}"?`;
    setConfirmState({
      title: table.da_co_hoa_don ? 'Ngừng sử dụng bàn' : 'Xoá bàn',
      message: confirmText,
      confirmLabel: table.da_co_hoa_don ? 'Ngừng sử dụng' : 'Xoá bàn',
      danger: true,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          const res = await apiRequest<{ message: string }>(`/api/quan-ly/ban/${table.ma_ban}`, {
            method: 'DELETE',
          });
          setNotice({ type: 'success', text: res.message });
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          setNotice({
            type: 'error',
            text: err instanceof ApiError ? err.message : 'Không thể xoá bàn.',
          });
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleRegenerateQr = (table: TableItem) => {
    setConfirmState({
      title: 'Tạo lại mã QR bàn',
      message: `Tạo lại mã QR cho "${table.ten_ban}"? Mã QR cũ dán trên bàn sẽ ngừng hoạt động ngay lập tức.`,
      confirmLabel: 'Tạo lại QR',
      danger: false,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          const updated = await apiRequest<TableItem>(`/api/quan-ly/ban/${table.ma_ban}/qr`, {
            method: 'POST',
          });
          setNotice({ type: 'success', text: `Đã tạo lại mã QR mới cho "${table.ten_ban}".` });
          setConfirmState(null);
          setPreviewQrTable(updated);
          await loadAll();
        } catch (err) {
          setNotice({
            type: 'error',
            text: err instanceof ApiError ? err.message : 'Không thể tạo lại mã QR.',
          });
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleSaveBankAccount = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBank(true);
    setNotice(null);
    try {
      await apiRequest('/api/quan-ly/tai-khoan-nhan-tien', {
        method: 'PUT',
        body: {
          ngan_hang: nganHang,
          so_tai_khoan: soTaiKhoan,
          ten_chu_tai_khoan: tenChuTaiKhoan,
        },
      });
      setNotice({
        type: 'success',
        text: 'Đã lưu tài khoản nhận tiền. Các hoá đơn đang chờ thanh toán vẫn giữ nguyên tài khoản snapshot cũ.',
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể lưu tài khoản nhận tiền.',
      });
    } finally {
      setSavingBank(false);
    }
  };

  return (
    <StaffLayout title="M12 — Bàn, QR và tài khoản nhận tiền">
      {notice && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái (2/3): Quản lý bàn & QR */}
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Danh sách bàn & Mã QR</h1>
              <p className="text-sm text-slate-500">
                Chỉ tạo lại QR khi bàn đang Trống; bàn có hoá đơn lịch sử sẽ chuyển Ngừng sử dụng.
              </p>
            </div>
            <Button onClick={openCreateTable}>
              <Plus className="h-4 w-4" />
              Thêm bàn
            </Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Bàn</th>
                  <th className="px-4 py-3">Khu vực</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      Đang tải danh sách bàn...
                    </td>
                  </tr>
                ) : (
                  tables.map((table) => {
                    const isBusy =
                      table.trang_thai === 'Đang phục vụ' ||
                      table.trang_thai === 'Chờ thanh toán';
                    const isDeactivated = table.trang_thai === 'Ngừng sử dụng';
                    return (
                      <tr key={table.ma_ban} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-900">{table.ten_ban}</td>
                        <td className="px-4 py-3 text-slate-700">{table.khu_vuc}</td>
                        <td className="px-4 py-3">
                          <Badge tone={getStatusTone(table.trang_thai)}>{table.trang_thai}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={isDeactivated}
                              onClick={() => setPreviewQrTable(table)}
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              Xem / Tải QR
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={table.trang_thai !== 'Trống'}
                              title="Chỉ tạo lại QR khi bàn Trống (U013)"
                              onClick={() => void handleRegenerateQr(table)}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              Tạo lại QR
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openEditTable(table)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isBusy || isDeactivated}
                              onClick={() => void handleDeleteTable(table)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Cột phải (1/3): Tài khoản nhận tiền VietQR (E4) */}
        <section>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Landmark className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Tài khoản nhận tiền</h2>
                <p className="text-xs text-slate-500">Dùng để tạo mã QR thanh toán VietQR</p>
              </div>
            </div>

            <form onSubmit={handleSaveBankAccount} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Ngân hàng</label>
                <select
                  value={nganHang}
                  onChange={(e) => setNganHang(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {!VIETQR_BANKS.includes(nganHang as (typeof VIETQR_BANKS)[number]) && nganHang && (
                    <option value={nganHang}>{nganHang}</option>
                  )}
                  {VIETQR_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{6,25}"
                  value={soTaiKhoan}
                  onChange={(e) => setSoTaiKhoan(e.target.value)}
                  placeholder="0123456789"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Tên chủ tài khoản
                </label>
                <input
                  type="text"
                  required
                  value={tenChuTaiKhoan}
                  onChange={(e) => setTenChuTaiKhoan(e.target.value)}
                  placeholder="NGUYEN VAN A"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
                />
              </div>

              <Button type="submit" disabled={savingBank} className="w-full">
                {savingBank ? 'Đang lưu...' : 'Lưu tài khoản nhận tiền'}
              </Button>
            </form>
          </div>
        </section>
      </div>

      {/* Modal thêm/sửa bàn */}
      <Modal
        open={tableModalOpen}
        title={editingTable ? 'Sửa thông tin bàn' : 'Thêm bàn mới'}
        onClose={() => setTableModalOpen(false)}
      >
        <form onSubmit={handleSaveTable} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Tên bàn</label>
            <input
              type="text"
              required
              value={tenBan}
              onChange={(e) => setTenBan(e.target.value)}
              placeholder="Ví dụ: Bàn 06"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Khu vực</label>
            <input
              type="text"
              required
              value={khuVuc}
              onChange={(e) => setKhuVuc(e.target.value)}
              placeholder="Ví dụ: Khu A / Tầng 1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTableModalOpen(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={savingTable}>
              {savingTable ? 'Đang lưu...' : 'Lưu bàn'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal xem & tải QR */}
      <Modal
        open={Boolean(previewQrTable)}
        title={`Mã QR — ${previewQrTable?.ten_ban ?? ''}`}
        onClose={() => setPreviewQrTable(null)}
      >
        {previewQrTable && previewQrTable.qr_url && (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <QRCodeCanvas value={previewQrTable.qr_url} size={220} />
            </div>
            <p className="break-all rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
              {previewQrTable.qr_url}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <a
                href={`/api/quan-ly/ban/${previewQrTable.ma_ban}/qr`}
                download={`qr-ban-${previewQrTable.ma_ban}.png`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                <Download className="h-4 w-4" />
                Tải ảnh PNG để in
              </a>
              <a
                href={previewQrTable.qr_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4" />
                Mở thử trang khách
              </a>
              <Button variant="secondary" onClick={() => setPreviewQrTable(null)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        danger={confirmState?.danger}
        loading={confirmLoading}
        onConfirm={async () => {
          if (confirmState) await confirmState.onConfirm();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </StaffLayout>
  );
}
