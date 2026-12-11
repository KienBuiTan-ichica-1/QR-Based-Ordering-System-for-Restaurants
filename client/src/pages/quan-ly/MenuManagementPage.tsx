import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, EyeOff, FolderPlus, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { StaffLayout } from '../../components/layout/StaffLayout';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Modal } from '../../components/ui/Modal';
import { ApiError, apiRequest, formatVnd } from '../../lib/api';

const DIET_OPTIONS = [
  { value: '', label: 'Không giới hạn' },
  { value: 'Ăn chay', label: 'Ăn chay' },
  { value: 'Thuần chay', label: 'Thuần chay' },
  { value: 'Không hải sản', label: 'Không hải sản' },
  { value: 'Ít dầu mỡ', label: 'Ít dầu mỡ' },
] as const;

interface Category {
  ma_danh_muc: number;
  ten_viet: string;
  ten_anh: string | null;
  so_luong_mon: number;
}

interface TasteTag {
  ma_the_vi: number;
  ma_code: string;
  nhan_viet: string;
  nhan_anh: string;
}

interface Dish {
  ma_mon: number;
  ten_viet: string;
  ten_anh: string | null;
  mo_ta_viet: string | null;
  mo_ta_anh: string | null;
  nguyen_lieu_viet: string | null;
  nguyen_lieu_anh: string | null;
  hinh_anh: string | null;
  gia: number;
  ma_danh_muc: number;
  ten_danh_muc_viet: string;
  muc_cay: number;
  che_do_an: string | null;
  tinh_trang: 'Còn' | 'Hết';
  hien_thi: 'Hiện' | 'Ẩn';
  the_vi: TasteTag[];
  da_co_trong_don: boolean;
}

interface DishFormState {
  ten_viet: string;
  ten_anh: string;
  mo_ta_viet: string;
  mo_ta_anh: string;
  nguyen_lieu_viet: string;
  nguyen_lieu_anh: string;
  hinh_anh: string;
  gia: string;
  ma_danh_muc: string;
  muc_cay: number;
  che_do_an: string;
  tinh_trang: 'Còn' | 'Hết';
  hien_thi: 'Hiện' | 'Ẩn';
  the_vi_ids: number[];
}

const EMPTY_DISH_FORM: DishFormState = {
  ten_viet: '',
  ten_anh: '',
  mo_ta_viet: '',
  mo_ta_anh: '',
  nguyen_lieu_viet: '',
  nguyen_lieu_anh: '',
  hinh_anh: '',
  gia: '',
  ma_danh_muc: '',
  muc_cay: 0,
  che_do_an: '',
  tinh_trang: 'Còn',
  hien_thi: 'Hiện',
  the_vi_ids: [],
};

/**
 * M11 — Quản lý - Thực đơn & Danh mục (U012, E1, E2, E8)
 * Gồm chế độ danh sách (tìm kiếm, lọc, quản lý danh mục) và chế độ form thêm/sửa món.
 */
export function MenuManagementPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasteTags, setTasteTags] = useState<TasteTag[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(
    null,
  );

  // Bộ lọc danh sách món
  const [search, setSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');

  // Modal Form món
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingDishId, setEditingDishId] = useState<number | null>(null);
  const [dishForm, setDishForm] = useState<DishFormState>(EMPTY_DISH_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingDish, setSavingDish] = useState(false);

  // Modal quản lý danh mục
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catTenViet, setCatTenViet] = useState('');
  const [catTenAnh, setCatTenAnh] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Hộp thoại xác nhận xoá món / danh mục
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (filterCategoryId) params.set('ma_danh_muc', filterCategoryId);
      const query = params.toString() ? `?${params.toString()}` : '';

      const [catRes, tagRes, dishRes] = await Promise.all([
        apiRequest<{ items: Category[] }>('/api/quan-ly/danh-muc'),
        apiRequest<{ items: TasteTag[] }>('/api/quan-ly/the-vi'),
        apiRequest<{ items: Dish[] }>(`/api/quan-ly/mon${query}`),
      ]);
      setCategories(catRes.items);
      setTasteTags(tagRes.items);
      setDishes(dishRes.items);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể tải dữ liệu thực đơn.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, filterCategoryId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateDish = () => {
    setEditingDishId(null);
    setDishForm({
      ...EMPTY_DISH_FORM,
      ma_danh_muc: categories[0] ? String(categories[0].ma_danh_muc) : '',
    });
    setDishModalOpen(true);
  };

  const openEditDish = (dish: Dish) => {
    setEditingDishId(dish.ma_mon);
    setDishForm({
      ten_viet: dish.ten_viet,
      ten_anh: dish.ten_anh || '',
      mo_ta_viet: dish.mo_ta_viet || '',
      mo_ta_anh: dish.mo_ta_anh || '',
      nguyen_lieu_viet: dish.nguyen_lieu_viet || '',
      nguyen_lieu_anh: dish.nguyen_lieu_anh || '',
      hinh_anh: dish.hinh_anh || '',
      gia: String(dish.gia),
      ma_danh_muc: String(dish.ma_danh_muc),
      muc_cay: dish.muc_cay,
      che_do_an: dish.che_do_an || '',
      tinh_trang: dish.tinh_trang,
      hien_thi: dish.hien_thi,
      the_vi_ids: dish.the_vi.map((t) => t.ma_the_vi),
    });
    setDishModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest<{ hinh_anh: string }>('/api/quan-ly/anh', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      setDishForm((prev) => ({ ...prev, hinh_anh: res.hinh_anh }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Tải ảnh thất bại.',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const toggleTasteTag = (tagId: number) => {
    setDishForm((prev) => ({
      ...prev,
      the_vi_ids: prev.the_vi_ids.includes(tagId)
        ? prev.the_vi_ids.filter((id) => id !== tagId)
        : [...prev.the_vi_ids, tagId],
    }));
  };

  const handleSaveDish = async (e: FormEvent) => {
    e.preventDefault();
    setSavingDish(true);
    setNotice(null);
    try {
      const payload = {
        ...dishForm,
        gia: Number(dishForm.gia),
        ma_danh_muc: Number(dishForm.ma_danh_muc),
      };
      const res = editingDishId
        ? await apiRequest<Dish & { canh_bao?: string }>(`/api/quan-ly/mon/${editingDishId}`, {
            method: 'PUT',
            body: payload,
          })
        : await apiRequest<Dish & { canh_bao?: string }>('/api/quan-ly/mon', {
            method: 'POST',
            body: payload,
          });

      setDishModalOpen(false);
      setNotice({
        type: res.canh_bao ? 'warning' : 'success',
        text: res.canh_bao
          ? `Đã lưu món. Lưu ý: ${res.canh_bao}`
          : editingDishId
            ? 'Đã cập nhật món ăn.'
            : 'Đã thêm món ăn mới.',
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể lưu món ăn.',
      });
    } finally {
      setSavingDish(false);
    }
  };

  const handleToggleVisibility = async (dish: Dish) => {
    const next = dish.hien_thi === 'Hiện' ? 'Ẩn' : 'Hiện';
    try {
      await apiRequest(`/api/quan-ly/mon/${dish.ma_mon}/hien-thi`, {
        method: 'PATCH',
        body: { hien_thi: next },
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể đổi hiển thị món.',
      });
    }
  };

  const handleToggleAvailability = async (dish: Dish) => {
    const next = dish.tinh_trang === 'Còn' ? 'Hết' : 'Còn';
    try {
      await apiRequest(`/api/quan-ly/mon/${dish.ma_mon}/tinh-trang`, {
        method: 'PATCH',
        body: { tinh_trang: next },
      });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể đổi tình trạng Còn/Hết.',
      });
    }
  };

  const handleDeleteDish = (dish: Dish) => {
    setConfirmState({
      title: 'Xoá món ăn',
      message: `Bạn chắc chắn muốn xoá hẳn món "${dish.ten_viet}" khỏi thực đơn?`,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await apiRequest(`/api/quan-ly/mon/${dish.ma_mon}`, { method: 'DELETE' });
          setNotice({ type: 'success', text: `Đã xoá món "${dish.ten_viet}".` });
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          setNotice({
            type: 'error',
            text: err instanceof ApiError ? err.message : 'Không thể xoá món ăn.',
          });
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      const body = { ten_viet: catTenViet, ten_anh: catTenAnh || null };
      if (editingCatId) {
        await apiRequest(`/api/quan-ly/danh-muc/${editingCatId}`, { method: 'PUT', body });
      } else {
        await apiRequest('/api/quan-ly/danh-muc', { method: 'POST', body });
      }
      setEditingCatId(null);
      setCatTenViet('');
      setCatTenAnh('');
      setNotice({ type: 'success', text: 'Đã lưu danh mục.' });
      await loadAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Không thể lưu danh mục.',
      });
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = (cat: Category) => {
    setConfirmState({
      title: 'Xoá danh mục',
      message: `Bạn chắc chắn muốn xoá danh mục "${cat.ten_viet}"?`,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await apiRequest(`/api/quan-ly/danh-muc/${cat.ma_danh_muc}`, { method: 'DELETE' });
          setNotice({ type: 'success', text: `Đã xoá danh mục "${cat.ten_viet}".` });
          setConfirmState(null);
          await loadAll();
        } catch (err) {
          setNotice({
            type: 'error',
            text: err instanceof ApiError ? err.message : 'Không thể xoá danh mục.',
          });
          setConfirmState(null);
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  return (
    <StaffLayout title="M11 — Quản lý thực đơn & danh mục">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Thực đơn quán ăn</h1>
          <p className="text-sm text-slate-500">
            Quản lý món ăn song ngữ (VI/EN), thẻ vị cho AI, hiển thị và danh mục.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
            <FolderPlus className="h-4 w-4" />
            Quản lý danh mục ({categories.length})
          </Button>
          <Button onClick={openCreateDish}>
            <Plus className="h-4 w-4" />
            Thêm món mới
          </Button>
        </div>
      </div>

      {notice && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : notice.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Thanh tìm kiếm & lọc */}
      <div className="mb-5 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên tiếng Việt hoặc tiếng Anh..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <select
          value={filterCategoryId}
          onChange={(e) => setFilterCategoryId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((cat) => (
            <option key={cat.ma_danh_muc} value={cat.ma_danh_muc}>
              {cat.ten_viet} ({cat.so_luong_mon})
            </option>
          ))}
        </select>
      </div>

      {/* Bảng danh sách món */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Món ăn</th>
              <th className="px-4 py-3">Danh mục</th>
              <th className="px-4 py-3">Giá</th>
              <th className="px-4 py-3">Thẻ vị / Cay</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Đang tải danh sách món...
                </td>
              </tr>
            ) : dishes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có món ăn nào khớp bộ lọc.
                </td>
              </tr>
            ) : (
              dishes.map((dish) => (
                <tr key={dish.ma_mon} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {dish.hinh_anh ? (
                        <img
                          src={dish.hinh_anh}
                          alt={dish.ten_viet}
                          className="h-12 w-12 rounded-lg object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">
                          Ảnh
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">{dish.ten_viet}</p>
                        <p className="text-xs text-slate-500">
                          {dish.ten_anh || <span className="italic text-amber-600">Chưa có tên EN</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{dish.ten_danh_muc_viet}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{formatVnd(dish.gia)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {dish.the_vi.map((tv) => (
                        <Badge key={tv.ma_the_vi} tone="blue">
                          {tv.nhan_viet}
                        </Badge>
                      ))}
                      {dish.muc_cay > 0 && <Badge tone="amber">Cay {dish.muc_cay}/3</Badge>}
                      {dish.che_do_an && <Badge tone="green">{dish.che_do_an}</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => void handleToggleAvailability(dish)}>
                        <Badge tone={dish.tinh_trang === 'Còn' ? 'green' : 'red'}>
                          {dish.tinh_trang}
                        </Badge>
                      </button>
                      <button type="button" onClick={() => void handleToggleVisibility(dish)}>
                        <Badge tone={dish.hien_thi === 'Hiện' ? 'slate' : 'amber'}>
                          {dish.hien_thi}
                        </Badge>
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        title={dish.hien_thi === 'Hiện' ? 'Ẩn món' : 'Hiện món'}
                        onClick={() => void handleToggleVisibility(dish)}
                      >
                        {dish.hien_thi === 'Hiện' ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEditDish(dish)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={dish.da_co_trong_don}
                        title={
                          dish.da_co_trong_don
                            ? 'Món đã từng nằm trong đơn — chỉ được Ẩn (E2)'
                            : 'Xoá hẳn món'
                        }
                        onClick={() => void handleDeleteDish(dish)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal thêm / sửa món (M11 Form) */}
      <Modal
        open={dishModalOpen}
        title={editingDishId ? 'Sửa thông tin món' : 'Thêm món mới'}
        onClose={() => setDishModalOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveDish} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Danh mục <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={dishForm.ma_danh_muc}
                onChange={(e) => setDishForm((p) => ({ ...p, ma_danh_muc: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((c) => (
                  <option key={c.ma_danh_muc} value={c.ma_danh_muc}>
                    {c.ten_viet}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Giá (VNĐ) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min={1000}
                step={500}
                value={dishForm.gia}
                onChange={(e) => setDishForm((p) => ({ ...p, gia: e.target.value }))}
                placeholder="45000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Tên món (Tiếng Việt) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={dishForm.ten_viet}
                onChange={(e) => setDishForm((p) => ({ ...p, ten_viet: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Tên món (Tiếng Anh)
              </label>
              <input
                type="text"
                value={dishForm.ten_anh}
                onChange={(e) => setDishForm((p) => ({ ...p, ten_anh: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Mô tả (Tiếng Việt)
              </label>
              <textarea
                rows={2}
                value={dishForm.mo_ta_viet}
                onChange={(e) => setDishForm((p) => ({ ...p, mo_ta_viet: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Mô tả (Tiếng Anh)
              </label>
              <textarea
                rows={2}
                value={dishForm.mo_ta_anh}
                onChange={(e) => setDishForm((p) => ({ ...p, mo_ta_anh: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Nguyên liệu chính (Tiếng Việt)
              </label>
              <input
                type="text"
                value={dishForm.nguyen_lieu_viet}
                onChange={(e) => setDishForm((p) => ({ ...p, nguyen_lieu_viet: e.target.value }))}
                placeholder="bún, thịt bò, sả..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Nguyên liệu chính (Tiếng Anh)
              </label>
              <input
                type="text"
                value={dishForm.nguyen_lieu_anh}
                onChange={(e) => setDishForm((p) => ({ ...p, nguyen_lieu_anh: e.target.value }))}
                placeholder="noodles, beef, lemongrass..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Upload ảnh */}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Ảnh món ăn</label>
            <div className="flex flex-wrap items-center gap-3">
              {dishForm.hinh_anh && (
                <img
                  src={dishForm.hinh_anh}
                  alt="Preview"
                  className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                />
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <Upload className="h-4 w-4" />
                {uploadingImage ? 'Đang tải...' : 'Chọn ảnh (JPG/PNG/WebP)'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {dishForm.hinh_anh && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDishForm((p) => ({ ...p, hinh_anh: '' }))}
                >
                  Gỡ ảnh
                </Button>
              )}
            </div>
          </div>

          {/* Thẻ vị, mức cay, chế độ ăn */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Thẻ vị (chọn nhiều)
              </label>
              <div className="flex flex-wrap gap-3">
                {tasteTags.map((tag) => (
                  <label key={tag.ma_the_vi} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={dishForm.the_vi_ids.includes(tag.ma_the_vi)}
                      onChange={() => toggleTasteTag(tag.ma_the_vi)}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    {tag.nhan_viet}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Mức cay (0 – 3)
              </label>
              <div className="flex gap-4">
                {[0, 1, 2, 3].map((level) => (
                  <label key={level} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="radio"
                      name="muc_cay"
                      checked={dishForm.muc_cay === level}
                      onChange={() => setDishForm((p) => ({ ...p, muc_cay: level }))}
                    />
                    {level}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Chế độ ăn phù hợp
              </label>
              <select
                value={dishForm.che_do_an}
                onChange={(e) => setDishForm((p) => ({ ...p, che_do_an: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {DIET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {dishForm.che_do_an &&
                  !DIET_OPTIONS.some((opt) => opt.value === dishForm.che_do_an) && (
                    <option value={dishForm.che_do_an}>{dishForm.che_do_an}</option>
                  )}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Hiển thị</label>
              <select
                value={dishForm.hien_thi}
                onChange={(e) =>
                  setDishForm((p) => ({ ...p, hien_thi: e.target.value as 'Hiện' | 'Ẩn' }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Hiện">Hiện</option>
                <option value="Ẩn">Ẩn</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tình trạng</label>
              <select
                value={dishForm.tinh_trang}
                onChange={(e) =>
                  setDishForm((p) => ({ ...p, tinh_trang: e.target.value as 'Còn' | 'Hết' }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Còn">Còn</option>
                <option value="Hết">Hết</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setDishModalOpen(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={savingDish}>
              {savingDish ? 'Đang lưu...' : 'Lưu món'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal quản lý danh mục (E8) */}
      <Modal
        open={catModalOpen}
        title="Quản lý danh mục món"
        onClose={() => setCatModalOpen(false)}
      >
        <form onSubmit={handleSaveCategory} className="mb-5 space-y-3 rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {editingCatId ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={catTenViet}
              onChange={(e) => setCatTenViet(e.target.value)}
              placeholder="Tên tiếng Việt *"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={catTenAnh}
              onChange={(e) => setCatTenAnh(e.target.value)}
              placeholder="Tên tiếng Anh"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            {editingCatId && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setEditingCatId(null);
                  setCatTenViet('');
                  setCatTenAnh('');
                }}
              >
                Huỷ sửa
              </Button>
            )}
            <Button type="submit" size="sm" disabled={savingCat}>
              {editingCatId ? 'Cập nhật' : 'Thêm danh mục'}
            </Button>
          </div>
        </form>

        <ul className="divide-y divide-slate-100">
          {categories.map((cat) => (
            <li key={cat.ma_danh_muc} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <p className="font-medium text-slate-900">{cat.ten_viet}</p>
                <p className="text-xs text-slate-500">
                  {cat.ten_anh || 'Chưa có tiếng Anh'} • {cat.so_luong_mon} món
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditingCatId(cat.ma_danh_muc);
                    setCatTenViet(cat.ten_viet);
                    setCatTenAnh(cat.ten_anh || '');
                  }}
                >
                  Sửa
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={cat.so_luong_mon > 0}
                  title={cat.so_luong_mon > 0 ? 'Không thể xoá danh mục còn món (E8)' : 'Xoá'}
                  onClick={() => void handleDeleteCategory(cat)}
                >
                  Xoá
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel="Xoá"
        danger
        loading={confirmLoading}
        onConfirm={async () => {
          if (confirmState) await confirmState.onConfirm();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </StaffLayout>
  );
}
