import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, chiTietLoi, maLoi } from '../../khach/api';
import { useThucDon } from '../../khach/api/use-thuc-don';
import { GHI_CHU_TOI_DA, useGioHang } from '../../khach/gio-hang/gio-hang-context';
import { KhungTrang, ThanhDuoi, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien, taoMaYeuCau } from '../../khach/tien-ich';

/**
 * M03 – GIỎ HÀNG VÀ GHI CHÚ (U004; luật B3–B7)
 *
 * - Sửa số lượng (+/-), ghi chú từng món (tối đa 200 ký tự, có bộ đếm), xoá món.
 * - Gửi đơn kèm maYeuCau để CHỐNG GỬI TRÙNG (B5) — xem giải thích trong guiDon.
 * - Lỗi server theo hợp đồng API:
 *     409 GIA_DOI            → cập nhật giá mới, khách xem lại rồi gửi lại
 *     422 MON_KHONG_CON      → tô đỏ món đã hết, khách xoá
 *     403 PHIEN_KHONG_HOP_LE → về M02 nhập lại mã
 *     403 PHIEN_DA_CHOT      → bàn đã chốt, không gọi thêm được
 *     mất mạng               → cho bấm gửi lại, KHÔNG tạo đơn trùng
 * Tên món lấy theo ngôn ngữ ĐANG CHỌN (tra trong thực đơn); giỏ chỉ lưu tên lúc thêm để dự phòng.
 */
export function M03GioHangPage() {
  const { maQr = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const gioHang = useGioHang();
  const { timMon } = useThucDon();
  const [dangGui, setDangGui] = useState(false);
  const [thongBao, setThongBao] = useState<string | null>(null);

  // maYeuCau của LẦN GỬI HIỆN TẠI. useRef (không phải useState) vì đổi giá trị không cần vẽ lại.
  const maYeuCau = useRef<string | null>(null);
  // Nội dung giỏ thay đổi → đây là một đơn KHÁC → phải dùng mã mới.
  useEffect(() => {
    maYeuCau.current = null;
  }, [gioHang.dsMon]);

  // Chưa vào bàn mà mở thẳng trang này → về M02.
  useEffect(() => {
    api
      .layTrangThaiPhien(maQr)
      .then((p) => !p.daVaoBan && navigate(`/ban/${maQr}/nhap-ma`, { replace: true }))
      .catch(() => {});
  }, [maQr, navigate]);

  const coMonKhongCon = gioHang.dsMon.some((m) => m.khongCon);

  async function guiDon() {
    // Lớp bảo vệ 1: đang gửi thì bỏ qua (chặn bấm liên tục).
    if (dangGui || gioHang.dsMon.length === 0 || coMonKhongCon) return;
    // Lớp bảo vệ 2, quan trọng hơn: mã chỉ tạo MỘT LẦN cho một nội dung giỏ. Nếu mạng chậm,
    // request đầu đã tới server nhưng khách không nhận được trả lời và bấm lại, thì lần gửi lại
    // mang ĐÚNG mã cũ → server nhận ra và không tạo đơn thứ hai.
    if (!maYeuCau.current) maYeuCau.current = taoMaYeuCau();
    setDangGui(true);
    setThongBao(null);
    try {
      const dsMon = gioHang.dsMon.map((m) => ({
        maMon: m.maMon,
        soLuong: m.soLuong,
        ghiChu: m.ghiChu.trim(),
        giaKhachThay: m.gia,
      }));
      const { maDon } = await api.guiDon(maYeuCau.current, dsMon, maQr);
      gioHang.lamTrong();
      navigate(`/ban/${maQr}/don`, { state: { maDon } });
    } catch (e) {
      switch (maLoi(e)) {
        case 'GIA_DOI':
          gioHang.capNhatGia(chiTietLoi<{ giaMoi: { maMon: number; gia: number }[] }>(e).giaMoi ?? []);
          setThongBao(t('m03.giaDoi'));
          break;
        case 'MON_KHONG_CON':
          gioHang.danhDauKhongCon(chiTietLoi<{ maMon: number[] }>(e).maMon ?? []);
          setThongBao(t('m03.monKhongCon'));
          break;
        case 'PHIEN_KHONG_HOP_LE':
          navigate(`/ban/${maQr}/nhap-ma`, { replace: true });
          break;
        case 'PHIEN_DA_CHOT':
          setThongBao(t('m03.phienDaChot'));
          break;
        case 'GUI_QUA_NHANH':
          setThongBao(t('m03.guiQuaNhanh'));
          break;
        case 'MAT_KET_NOI':
          setThongBao(t('m03.matKetNoi')); // giữ nguyên maYeuCau để bấm lại không tạo đơn trùng
          break;
        default:
          setThongBao(t('m03.loiKhac'));
      }
    } finally {
      setDangGui(false);
    }
  }

  if (gioHang.dsMon.length === 0) {
    return (
      <KhungTrang tieuDe={t('m03.tieuDe')} quayLaiVe={`/ban/${maQr}`}>
        <div className="flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-sm text-slate-600">{t('m03.trong')}</p>
          <Link className={LOP.linkChinh} to={`/ban/${maQr}`}>
            {t('m03.xemThucDon')}
          </Link>
        </div>
      </KhungTrang>
    );
  }

  return (
    <KhungTrang tieuDe={t('m03.tieuDe')} quayLaiVe={`/ban/${maQr}`} coThanhDuoi>
      <ul className="flex flex-col gap-3 p-3">
        {gioHang.dsMon.map((m) => (
          <li key={m.maMon} className={`${LOP.the} flex flex-col gap-2 ${m.khongCon ? 'border-red-400 bg-red-50' : ''}`}>
            <div className="flex items-start justify-between gap-2">
              <strong className="text-sm text-slate-900">{timMon(m.maMon)?.ten ?? m.ten}</strong>
              <span className="text-sm text-slate-700">
                {dinhDangTien(m.gia * m.soLuong)}
                {t('chung.dong')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  className="h-8 w-8 rounded-full border border-slate-300 text-lg leading-none"
                  onClick={() => gioHang.doiSoLuong(m.maMon, -1)}
                  aria-label="-"
                >
                  −
                </button>
                <span className="w-5 text-center font-semibold">{m.soLuong}</span>
                <button
                  className="h-8 w-8 rounded-full border border-slate-300 text-lg leading-none"
                  onClick={() => gioHang.doiSoLuong(m.maMon, +1)}
                  aria-label="+"
                >
                  +
                </button>
              </div>
              <button className={LOP.lienKet} onClick={() => gioHang.xoa(m.maMon)}>
                {t('m03.xoa')}
              </button>
            </div>
            <textarea
              value={m.ghiChu}
              onChange={(e) => gioHang.doiGhiChu(m.maMon, e.target.value)}
              placeholder={t('m03.ghiChu')}
              maxLength={GHI_CHU_TOI_DA}
              rows={2}
              className={LOP.oNhap}
            />
            <div className={`${LOP.ghiChuNho} text-right`}>
              {m.ghiChu.length}/{GHI_CHU_TOI_DA}
            </div>
          </li>
        ))}
      </ul>

      {thongBao && <ThongBao loai="loi">{thongBao}</ThongBao>}

      <ThanhDuoi>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-600">
            {t('m03.tamTinh')}:{' '}
            <strong className="text-slate-900">
              {dinhDangTien(gioHang.tamTinh)}
              {t('chung.dong')}
            </strong>
          </span>
          <Button onClick={guiDon} disabled={dangGui || coMonKhongCon}>
            {dangGui ? t('m03.dangGui') : t('m03.guiDon')}
          </Button>
        </div>
      </ThanhDuoi>
    </KhungTrang>
  );
}
