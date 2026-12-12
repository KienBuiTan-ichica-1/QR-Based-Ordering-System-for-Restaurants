import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, chiTietLoi, maLoi, type GoiY, type MonKhach } from '../../khach/api';
import { useThucDon } from '../../khach/api/use-thuc-don';
import { useGioHang } from '../../khach/gio-hang/gio-hang-context';
import { ngonNguHienTai } from '../../khach/i18n';
import { AnhMon, KhungTrang, ThanhDuoi, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien } from '../../khach/tien-ich';

/**
 * M04 – GỢI Ý MÓN BẰNG AI (U006; B-09, luật F1–F9)
 *
 * Khách chọn khẩu vị (nhiều), chế độ ăn, ngân sách, ghi chú → server trả { maMon, lyDo }.
 * Giao diện tra món trong thực đơn đang tải để hiện tên, giá, nút Thêm vào giỏ.
 * Server đã lọc lại kết quả AI (món thật, còn bán, đúng chế độ ăn, đúng ngân sách).
 *
 * duPhong = true: AI lỗi/chậm, server gợi ý theo thẻ vị → lyDo rỗng, giao diện tự ghép câu
 * "Hợp khẩu vị: Ngọt, Chua" từ theViTrung.
 * Luật PA2: ngân sách là GIÁ TỐI ĐA MỖI MÓN (F1); phải chọn ít nhất một tiêu chí (U006 2a);
 * hết lượt vẫn có gợi ý cơ bản (U006 1a) — server trả 429 kèm danh sách trong details.
 */
const THE_VI = ['Cay', 'Ngot', 'Chua', 'Man'];
const GHI_CHU_TOI_DA = 200;

export function M04GoiYMonPage() {
  const { maQr = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const gioHang = useGioHang();
  const { timMon } = useThucDon();

  const [theVi, setTheVi] = useState<string[]>([]);
  const [cheDoAn, setCheDoAn] = useState('');
  const [nganSach, setNganSach] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [dangGoi, setDangGoi] = useState(false);
  const [ketQua, setKetQua] = useState<{ goiY: GoiY[]; duPhong: boolean; hetLuot?: boolean } | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [luot, setLuot] = useState<number | null>(null);
  const [daThem, setDaThem] = useState<number[]>([]);

  useEffect(() => {
    api.layLuotAi().then((d) => setLuot(d.soLuotConLai)).catch(() => {});
  }, []);

  // U006 2a: chưa chọn tiêu chí nào thì không gửi (server cũng chặn bằng 400 CHUA_CHON_TIEU_CHI).
  const coTieuChi = theVi.length > 0 || cheDoAn !== '' || Number(nganSach) > 0 || ghiChu.trim() !== '';
  const doiTheVi = (v: string) => setTheVi((cu) => (cu.includes(v) ? cu.filter((x) => x !== v) : [...cu, v]));

  async function goiY(e: FormEvent) {
    e.preventDefault();
    if (dangGoi || !coTieuChi) return;
    setDangGoi(true);
    setLoi(null);
    try {
      const kq = await api.goiYMon({
        theVi,
        cheDoAn: cheDoAn || null,
        nganSach: nganSach ? Number(nganSach) : null,
        ghiChu: ghiChu.trim(),
        ngonNgu: ngonNguHienTai(),
      });
      setKetQua(kq);
      setLuot(kq.soLuotConLai);
    } catch (e2) {
      const code = maLoi(e2);
      if (code === 'HET_LUOT_AI') {
        setLuot(0);
        // Server gửi kèm gợi ý cơ bản trong details của lỗi 429 → vẫn hiện cho khách.
        const goiYCoBan = chiTietLoi<{ goiY: GoiY[] }>(e2).goiY;
        if (goiYCoBan) setKetQua({ goiY: goiYCoBan, duPhong: true, hetLuot: true });
        else setLoi(t('chung.hetLuotAi'));
      } else if (code === 'CHUA_CHON_TIEU_CHI') setLoi(t('m04.canTieuChi'));
      else if (code === 'GUI_QUA_NHANH') setLoi(t('chung.guiQuaNhanh'));
      else if (code === 'MAT_KET_NOI') setLoi(t('chung.matKetNoi'));
      else setLoi(t('chung.loiKhac'));
    } finally {
      setDangGoi(false);
    }
  }

  function them(mon: MonKhach) {
    gioHang.them(mon);
    setDaThem((cu) => [...cu, mon.maMon]);
  }

  // Lý do: của AI, hoặc câu tự ghép khi là gợi ý dự phòng.
  const lyDo = (g: GoiY) =>
    g.lyDo ||
    (g.theViTrung?.length
      ? t('m04.lyDoDuPhong', { vi: g.theViTrung.map((v) => t(`theVi.${v}`, { defaultValue: v })).join(', ') })
      : '');

  const dsGoiY = (ketQua?.goiY ?? [])
    .map((g) => ({ g, mon: timMon(g.maMon) }))
    .filter((x): x is { g: GoiY; mon: MonKhach } => x.mon !== null && x.mon.tinhTrang === 'Con');

  return (
    <KhungTrang tieuDe={t('m04.tieuDe')} quayLaiVe={`/ban/${maQr}`} coThanhDuoi={gioHang.tongSoLuong > 0}>
      <form className="flex flex-col gap-4 p-3" onSubmit={goiY}>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-800">{t('m04.khauVi')}</legend>
          <div className="flex flex-wrap gap-2">
            {THE_VI.map((v) => (
              <label key={v} className={theVi.includes(v) ? LOP.chipChon : LOP.chip}>
                <input type="checkbox" className="sr-only" checked={theVi.includes(v)} onChange={() => doiTheVi(v)} />
                {t(`theVi.${v}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t('m04.cheDoAn')}
          {/* Giá trị gửi server là chữ trong CSDL ('Ăn chay'), không phụ thuộc ngôn ngữ giao diện */}
          <select className={LOP.oNhap} value={cheDoAn} onChange={(e) => setCheDoAn(e.target.value)}>
            <option value="">{t('m04.khongYeuCau')}</option>
            <option value="Ăn chay">{t('m04.anChay')}</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t('m04.nganSach')}
          <input
            className={LOP.oNhap}
            type="number"
            inputMode="numeric"
            min="1000"
            step="1000"
            value={nganSach}
            onChange={(e) => setNganSach(e.target.value)}
            placeholder="60000"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-800">
          {t('m04.ghiChu')}
          <textarea
            className={LOP.oNhap}
            value={ghiChu}
            maxLength={GHI_CHU_TOI_DA}
            rows={2}
            onChange={(e) => setGhiChu(e.target.value)}
          />
          <span className={`${LOP.ghiChuNho} text-right font-normal`}>
            {ghiChu.length}/{GHI_CHU_TOI_DA}
          </span>
        </label>

        {!coTieuChi && <p className={LOP.ghiChuNho}>{t('m04.canTieuChi')}</p>}
        {/* Hết lượt vẫn cho bấm: server trả gợi ý cơ bản, không gọi AI (U006 1a) */}
        <Button type="submit" className="w-full py-3" disabled={dangGoi || !coTieuChi}>
          {dangGoi ? t('m04.dangGoiY') : `✨ ${t('m04.goiY')}`}
        </Button>
        {luot !== null && <p className={LOP.ghiChuNho}>{t('chung.luotConLai', { so: luot })}</p>}
        <p className={LOP.ghiChuNho}>{t('chung.luuYDiUng')}</p>
      </form>

      {loi && <ThongBao loai="loi">{loi}</ThongBao>}

      {ketQua && (
        <section className="flex flex-col gap-3 p-3">
          <h2 className="text-base font-semibold text-slate-900">{t('m04.ketQua')}</h2>
          {ketQua.duPhong && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {ketQua.hetLuot ? t('m04.hetLuotDuPhong') : t('m04.duPhong')}
            </p>
          )}
          {dsGoiY.length === 0 && <p className="text-sm text-slate-600">{t('m04.khongCoMon')}</p>}
          <ul className="flex flex-col gap-3">
            {dsGoiY.map(({ g, mon }) => (
              <li key={mon.maMon} className={`${LOP.the} flex gap-3`}>
                <AnhMon ten={mon.ten} hinhAnh={mon.hinhAnh} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="font-semibold text-slate-900">{mon.ten}</h3>
                  {lyDo(g) && <p className="text-xs text-slate-600">💡 {lyDo(g)}</p>}
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <strong className="text-sm">
                      {dinhDangTien(mon.gia)}
                      {t('chung.dong')}
                    </strong>
                    <Button size="sm" onClick={() => them(mon)}>
                      {daThem.includes(mon.maMon) ? t('m04.daThem') : `+ ${t('m04.themVaoGio')}`}
                    </Button>
                  </div>
                  <Link className={`${LOP.lienKet} text-xs`} to={`/ban/${maQr}/hoi-dap/${mon.maMon}`}>
                    💬 {t('m04.hoiVeMon')}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {gioHang.tongSoLuong > 0 && (
        <ThanhDuoi>
          <button
            className="flex w-full items-center justify-between rounded-lg bg-brand-600 px-4 py-3 text-sm font-medium text-white hover:bg-brand-700"
            onClick={() => navigate(`/ban/${maQr}/gio-hang`)}
          >
            <span>{t('m01.gioHang', { so: gioHang.tongSoLuong })}</span>
            <strong>
              {dinhDangTien(gioHang.tamTinh)}
              {t('chung.dong')} →
            </strong>
          </button>
        </ThanhDuoi>
      )}
    </KhungTrang>
  );
}
