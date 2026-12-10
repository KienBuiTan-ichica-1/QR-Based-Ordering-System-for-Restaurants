import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CreditCard,
  Download,
  Receipt,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { StaffLayout } from '../../components/layout/StaffLayout';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ApiError, apiRequest, formatVnd } from '../../lib/api';

type Granularity = 'ngay' | 'tuan' | 'thang';

interface StatisticsPayload {
  ky: Granularity;
  tu_ngay: string;
  den_ngay: string;
  tong_quan: {
    tong_doanh_thu: number;
    so_hoa_don: number;
    gia_tri_trung_binh: number;
    tong_mon_da_ban: number;
  };
  theo_hinh_thuc: Array<{
    hinh_thuc: 'Tiền mặt' | 'Chuyển khoản' | 'Khác';
    so_hoa_don: number;
    doanh_thu: number;
  }>;
  doanh_thu_theo_ky: Array<{
    nhan: string;
    doanh_thu: number;
    so_hoa_don: number;
  }>;
  mon_ban_chay: Array<{
    ma_mon: number;
    ten_viet: string;
    ten_danh_muc_viet: string;
    so_luong_ban: number;
    doanh_thu: number;
  }>;
  theo_danh_muc: Array<{
    ma_danh_muc: number;
    ten_viet: string;
    so_luong_ban: number;
    doanh_thu: number;
  }>;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Trang Thống kê doanh thu & món bán chạy (chỉ vai trò quản lý, chỉ tính hoá đơn Đã thanh toán).
 */
export function StatisticsPage() {
  const [ky, setKy] = useState<Granularity>('ngay');
  const [tuNgay, setTuNgay] = useState('');
  const [denNgay, setDenNgay] = useState('');
  const [data, setData] = useState<StatisticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(
    async (opts?: { ky?: Granularity; tu_ngay?: string; den_ngay?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const nextKy = opts?.ky ?? ky;
        const nextFrom = opts?.tu_ngay !== undefined ? opts.tu_ngay : tuNgay;
        const nextTo = opts?.den_ngay !== undefined ? opts.den_ngay : denNgay;

        const params = new URLSearchParams();
        params.set('ky', nextKy);
        if (nextFrom) params.set('tu_ngay', nextFrom);
        if (nextTo) params.set('den_ngay', nextTo);

        const res = await apiRequest<StatisticsPayload>(
          `/api/quan-ly/thong-ke?${params.toString()}`,
        );
        setData(res);
        setTuNgay(res.tu_ngay);
        setDenNgay(res.den_ngay);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Không thể tải dữ liệu thống kê.');
      } finally {
        setLoading(false);
      }
    },
    [ky, tuNgay, denNgay],
  );

  useEffect(() => {
    void fetchStats({ ky: 'ngay', tu_ngay: '', den_ngay: '' });
    // Chỉ gọi lần đầu khi vào trang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectGranularity = (nextKy: Granularity) => {
    setKy(nextKy);
    setTuNgay('');
    setDenNgay('');
    void fetchStats({ ky: nextKy, tu_ngay: '', den_ngay: '' });
  };

  const handleExportCsv = () => {
    if (!data) return;
    const lines: string[] = [];
    lines.push(['Báo cáo thống kê doanh thu', `${data.tu_ngay} đến ${data.den_ngay}`].join(','));
    lines.push('');
    lines.push('--- DOANH THU THEO KỲ ---');
    lines.push(['Kỳ', 'Số hoá đơn', 'Doanh thu (VNĐ)'].join(','));
    for (const row of data.doanh_thu_theo_ky) {
      lines.push([escapeCsvCell(row.nhan), row.so_hoa_don, row.doanh_thu].join(','));
    }
    lines.push('');
    lines.push('--- TOP MÓN BÁN CHẠY ---');
    lines.push(['Hạng', 'Tên món', 'Danh mục', 'Số lượng bán', 'Doanh thu (VNĐ)'].join(','));
    data.mon_ban_chay.forEach((dish, idx) => {
      lines.push(
        [
          idx + 1,
          escapeCsvCell(dish.ten_viet),
          escapeCsvCell(dish.ten_danh_muc_viet),
          dish.so_luong_ban,
          dish.doanh_thu,
        ].join(','),
      );
    });

    // Thêm BOM UTF-8 để mở trực tiếp bằng Excel không bị lỗi tiếng Việt
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `thong-ke-${data.tu_ngay}-den-${data.den_ngay}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const maxRevenueInSeries = Math.max(
    ...(data?.doanh_thu_theo_ky.map((p) => p.doanh_thu) ?? [0]),
    1,
  );
  const maxDishQty = Math.max(...(data?.mon_ban_chay.map((d) => d.so_luong_ban) ?? [0]), 1);
  const totalRevenue = data?.tong_quan.tong_doanh_thu ?? 0;

  return (
    <StaffLayout title="Thống kê doanh thu & món bán chạy">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Thống kê doanh thu</h1>
          <p className="text-sm text-slate-500">
            Chỉ tính các hoá đơn <span className="font-medium text-emerald-700">Đã thanh toán</span>{' '}
            và loại trừ món đã huỷ; doanh thu tính theo giá lúc đặt.
          </p>
        </div>
        <Button variant="secondary" disabled={!data} onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Xuất CSV
        </Button>
      </div>

      {/* Bộ lọc kỳ & khoảng ngày */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { value: 'ngay', label: 'Theo ngày (7 ngày)' },
              { value: 'tuan', label: 'Theo tuần' },
              { value: 'thang', label: 'Theo tháng' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleSelectGranularity(tab.value)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                ky === tab.value
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchStats();
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Từ ngày</label>
            <input
              type="date"
              value={tuNgay}
              onChange={(e) => setTuNgay(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">Đến ngày</label>
            <input
              type="date"
              value={denNgay}
              onChange={(e) => setDenNgay(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <Button type="submit" size="md" disabled={loading}>
            Lọc dữ liệu
          </Button>
        </form>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 4 thẻ KPI tổng quan */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Tổng doanh thu</span>
            <TrendingUp className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? '...' : formatVnd(data?.tong_quan.tong_doanh_thu ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Hoá đơn hoàn tất</span>
            <Receipt className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? '...' : data?.tong_quan.so_hoa_don ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">TB mỗi hoá đơn</span>
            <CreditCard className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? '...' : formatVnd(data?.tong_quan.gia_tri_trung_binh ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Tổng phần món bán</span>
            <Utensils className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {loading ? '...' : data?.tong_quan.tong_mon_da_ban ?? 0}
          </p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Biểu đồ cột doanh thu theo kỳ */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">Biểu đồ doanh thu theo kỳ</h2>
            </div>
            {data && (
              <span className="text-xs text-slate-500">
                {data.tu_ngay} → {data.den_ngay}
              </span>
            )}
          </div>

          {loading ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-500">
              Đang tải biểu đồ...
            </div>
          ) : !data || data.doanh_thu_theo_ky.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-sm text-slate-500">
              Chưa có hoá đơn đã thanh toán trong khoảng thời gian này.
            </div>
          ) : (
            <div className="overflow-x-auto pb-2">
              <div className="flex h-64 min-w-[420px] items-end gap-3 border-b border-slate-200 px-2 pt-8">
                {data.doanh_thu_theo_ky.map((point) => {
                  const pct = Math.max(Math.round((point.doanh_thu / maxRevenueInSeries) * 100), 4);
                  return (
                    <div
                      key={point.nhan}
                      className="group flex flex-1 flex-col items-center justify-end h-full"
                    >
                      <span className="mb-1 text-[11px] font-medium text-slate-600">
                        {Math.round(point.doanh_thu / 1000)}k
                      </span>
                      <div
                        className="w-full max-w-[52px] rounded-t-lg bg-brand-500 transition-colors group-hover:bg-brand-600"
                        style={{ height: `${pct}%` }}
                        title={`${point.nhan}: ${formatVnd(point.doanh_thu)} (${point.so_hoa_don} hoá đơn)`}
                      />
                      <span className="mt-2 text-xs text-slate-600 whitespace-nowrap">
                        {point.nhan.length === 10 ? point.nhan.slice(5) : point.nhan}
                      </span>
                      <span className="text-[11px] text-slate-400">{point.so_hoa_don} HĐ</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Cơ cấu thanh toán & doanh thu theo danh mục */}
        <section className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">Theo hình thức thanh toán</h2>
            {!data || data.theo_hinh_thuc.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
            ) : (
              <div className="space-y-3">
                {data.theo_hinh_thuc.map((item) => {
                  const pct =
                    totalRevenue > 0 ? Math.round((item.doanh_thu / totalRevenue) * 100) : 0;
                  return (
                    <div key={item.hinh_thuc}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">
                          {item.hinh_thuc} ({item.so_hoa_don} HĐ)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatVnd(item.doanh_thu)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            item.hinh_thuc === 'Chuyển khoản' ? 'bg-sky-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">Doanh thu theo danh mục</h2>
            {!data || data.theo_danh_muc.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
            ) : (
              <div className="space-y-3">
                {data.theo_danh_muc.map((cat) => {
                  const pct =
                    totalRevenue > 0 ? Math.round((cat.doanh_thu / totalRevenue) * 100) : 0;
                  return (
                    <div key={cat.ma_danh_muc}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-800">
                          {cat.ten_viet} ({cat.so_luong_ban} phần)
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatVnd(cat.doanh_thu)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bảng Top 10 món bán chạy */}
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Top 10 món bán chạy</h2>
          <p className="text-xs text-slate-500">
            Xếp hạng theo số lượng phần món đã bán (không tính món Huỷ).
          </p>
        </div>
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 w-16">Hạng</th>
              <th className="px-4 py-3">Tên món</th>
              <th className="px-4 py-3">Danh mục</th>
              <th className="px-4 py-3">Số lượng bán</th>
              <th className="px-4 py-3 text-right">Doanh thu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Đang tải bảng xếp hạng món...
                </td>
              </tr>
            ) : !data || data.mon_ban_chay.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  Chưa có món nào được bán trong khoảng thời gian này.
                </td>
              </tr>
            ) : (
              data.mon_ban_chay.map((dish, idx) => {
                const widthPct = Math.max(Math.round((dish.so_luong_ban / maxDishQty) * 100), 8);
                return (
                  <tr key={dish.ma_mon} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Badge tone={idx === 0 ? 'amber' : idx < 3 ? 'blue' : 'slate'}>
                        #{idx + 1}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{dish.ten_viet}</td>
                    <td className="px-4 py-3 text-slate-600">{dish.ten_danh_muc_viet}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-10 font-semibold text-slate-800">
                          {dish.so_luong_ban}
                        </span>
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatVnd(dish.doanh_thu)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </StaffLayout>
  );
}
