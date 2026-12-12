import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, chiTietLoi, maLoi, type LoaiTraLoi } from '../../khach/api';
import { useThucDon } from '../../khach/api/use-thuc-don';
import { ngonNguHienTai } from '../../khach/i18n';
import { AnhMon, KhungTrang, ThanhDuoi, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien, docLuu } from '../../khach/tien-ich';

/**
 * M05 – HỎI ĐÁP VỀ MỘT MÓN (U007; B-09; PA2 F5, F6)
 *
 * Mở từ nút 💬 trên thẻ món ở M01 hoặc M04: /ban/3/hoi-dap/101 = hỏi về món 101.
 * - Đầu trang: tên, giá món đang hỏi. AI chỉ biết dữ liệu của MÓN NÀY (luật ở server).
 * - Câu hỏi nhanh theo PA2: món là gì, vị, nguyên liệu, mức cay, cách ăn.
 * - Câu hỏi dị ứng → trả lời cố định "hỏi nhân viên" (F6), không tốn lượt.
 * - AI lỗi / hết lượt → hiện mô tả và nguyên liệu có sẵn của món (U007 1a, 3a).
 * - Lịch sử lưu sessionStorage theo món: tải lại trang vẫn còn, đóng tab thì mất (tinh thần N10).
 */
const CAU_HOI_TOI_DA = 300;

interface TinNhan {
  ai: 'khach' | 'ai';
  noiDung: string;
  loai?: LoaiTraLoi | 'loi';
}

const MAU_BONG: Record<string, string> = {
  khach: 'self-end bg-brand-600 text-white',
  ai: 'self-start border border-slate-200 bg-white text-slate-800',
  'di-ung': 'self-start border border-amber-300 bg-amber-50 text-amber-900',
  loi: 'self-start border border-red-200 bg-red-50 text-red-700',
};

export function M05HoiDapPage() {
  const { maQr = '', maMon = '' } = useParams();
  const { t } = useTranslation();
  const { thucDon, timMon } = useThucDon();
  const mon = timMon(maMon);
  const khoaLuu = `hoi_dap_ban_${maQr}_mon_${maMon}`;

  const [lichSu, setLichSu] = useState<TinNhan[]>(() => docLuu(sessionStorage, khoaLuu, []));
  const [cauHoi, setCauHoi] = useState('');
  const [dangHoi, setDangHoi] = useState(false);
  const [luot, setLuot] = useState<number | null>(null);
  const cuoiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionStorage.setItem(khoaLuu, JSON.stringify(lichSu));
    cuoiRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [khoaLuu, lichSu]);

  useEffect(() => {
    api.layLuotAi().then((d) => setLuot(d.soLuotConLai)).catch(() => {});
  }, []);

  async function gui(noiDung: string) {
    const cau = noiDung.trim();
    if (!cau || dangHoi) return;
    setLichSu((cu) => [...cu, { ai: 'khach', noiDung: cau }]);
    setCauHoi('');
    setDangHoi(true);
    try {
      const kq = await api.hoiDap(Number(maMon), cau, ngonNguHienTai());
      setLuot(kq.soLuotConLai);
      setLichSu((cu) => [...cu, { ai: 'ai', noiDung: kq.traLoi, loai: kq.loai }]);
    } catch (e) {
      const code = maLoi(e);
      // Hết lượt: server vẫn gửi kèm thông tin có sẵn của món → hiện như một câu trả lời.
      const traLoi = chiTietLoi<{ traLoi: string }>(e).traLoi;
      if (code === 'HET_LUOT_AI') setLuot(0);
      if (code === 'HET_LUOT_AI' && traLoi) {
        setLichSu((cu) => [...cu, { ai: 'ai', noiDung: traLoi, loai: 'het-luot' }]);
        return;
      }
      const thongBao =
        code === 'HET_LUOT_AI'
          ? t('chung.hetLuotAi')
          : code === 'KHONG_TIM_THAY_MON'
            ? t('m05.khongCoMon')
            : code === 'GUI_QUA_NHANH'
              ? t('chung.guiQuaNhanh')
              : code === 'MAT_KET_NOI'
                ? t('chung.matKetNoi')
                : t('chung.loiKhac');
      setLichSu((cu) => [...cu, { ai: 'ai', noiDung: thongBao, loai: 'loi' }]);
    } finally {
      setDangHoi(false);
    }
  }

  const goiYNhanh = t('m05.goiYNhanh', { returnObjects: true }) as unknown;
  const khongCoMon = thucDon && !mon; // mã món sai hoặc món bị ẩn → không cho hỏi

  return (
    <KhungTrang tieuDe={t('m05.tieuDe')} quayLaiVe={`/ban/${maQr}`} coThanhDuoi>
      <div className="flex flex-col gap-3 p-3">
        {mon && (
          <div className={`${LOP.the} flex items-center gap-3`}>
            <AnhMon ten={mon.ten} hinhAnh={mon.hinhAnh} nho />
            <div>
              <h2 className="font-semibold text-slate-900">{mon.ten}</h2>
              <p className="text-sm text-slate-600">
                {dinhDangTien(mon.gia)}
                {t('chung.dong')}
              </p>
            </div>
          </div>
        )}
        {khongCoMon && <ThongBao loai="loi">{t('m05.khongCoMon')}</ThongBao>}
        {!thucDon && <p className="text-center text-sm text-slate-500">{t('chung.dangTai')}</p>}

        <div className="flex flex-col gap-2">
          {mon && <p className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${MAU_BONG.ai}`}>{t('m05.chao', { ten: mon.ten })}</p>}
          {lichSu.map((tin, i) => (
            <p
              key={i}
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${
                MAU_BONG[tin.ai === 'khach' ? 'khach' : tin.loai === 'di-ung' || tin.loai === 'loi' ? tin.loai : 'ai']
              }`}
            >
              {tin.noiDung}
              {tin.loai === 'du-phong' && <span className="block text-xs text-slate-500">{t('m05.duPhong')}</span>}
              {tin.loai === 'het-luot' && <span className="block text-xs text-slate-500">{t('m05.hetLuot')}</span>}
            </p>
          ))}
          {dangHoi && (
            <p className={`max-w-[85%] animate-pulse rounded-2xl px-3 py-2 text-sm ${MAU_BONG.ai}`}>{t('m05.dangTraLoi')}</p>
          )}
          <div ref={cuoiRef} />
        </div>

        {mon && Array.isArray(goiYNhanh) && (
          <div className="flex flex-wrap gap-2">
            {(goiYNhanh as string[]).map((c) => (
              <button key={c} className={LOP.chip} disabled={dangHoi} onClick={() => gui(c)}>
                {c}
              </button>
            ))}
          </div>
        )}
        <p className={LOP.ghiChuNho}>{t('chung.luuYDiUng')}</p>
        {luot !== null && <p className={LOP.ghiChuNho}>{t('chung.luotConLai', { so: luot })}</p>}
        <Link className={LOP.lienKet} to={`/ban/${maQr}`}>
          ← {t('m05.veThucDon')}
        </Link>
      </div>

      <ThanhDuoi>
        <form
          className="flex items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void gui(cauHoi);
          }}
        >
          <div className="flex flex-1 flex-col">
            <input
              className={LOP.oNhap}
              value={cauHoi}
              maxLength={CAU_HOI_TOI_DA}
              onChange={(e) => setCauHoi(e.target.value)}
              placeholder={t('m05.oNhap')}
              aria-label={t('m05.oNhap')}
              disabled={!mon}
            />
            <span className={`${LOP.ghiChuNho} text-right`}>
              {cauHoi.length}/{CAU_HOI_TOI_DA}
            </span>
          </div>
          {/* Hết lượt vẫn cho gửi: server trả thông tin có sẵn của món, không gọi AI */}
          <Button type="submit" disabled={dangHoi || !cauHoi.trim() || !mon}>
            {t('m05.gui')}
          </Button>
        </form>
      </ThanhDuoi>
    </KhungTrang>
  );
}
