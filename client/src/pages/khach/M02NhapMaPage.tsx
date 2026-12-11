import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, chiTietLoi, maLoi } from '../../khach/api';
import { KhungTrang, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { dinhDangDemNguoc } from '../../khach/tien-ich';

/**
 * M02 – NHẬP MÃ VÀO BÀN (U003; luật A3–A8)
 *
 * - 6 ô, mỗi ô một chữ số. Gõ xong tự nhảy ô sau; Backspace ở ô trống lùi về ô trước;
 *   dán cả 6 số một lần cũng được.
 * - Sai mã: báo số lần còn lại. Sai 5 lần: server khoá 5 phút → đồng hồ đếm ngược.
 * - Đúng mã: sang M03 Giỏ hàng.
 * Việc đếm sai và khoá do SERVER quyết định (Người A). Giao diện không tự đếm, vì khách có thể
 * tải lại trang để "xoá" bộ đếm phía trình duyệt.
 */
const DO_DAI_MA = 6;
const RONG = () => Array<string>(DO_DAI_MA).fill('');

export function M02NhapMaPage() {
  const { maQr = '' } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { biThuHoi?: boolean } | null }; // M06/M07 gửi khi bị thu hồi

  const [chuSo, setChuSo] = useState(RONG);
  const [dangGui, setDangGui] = useState(false);
  const [thongBao, setThongBao] = useState<string | null>(state?.biThuHoi ? t('m02.biThuHoi') : null);
  const [khoaDen, setKhoaDen] = useState<number | null>(null); // thời điểm hết khoá (ms)
  const [giayConLai, setGiayConLai] = useState(0);
  const oNhap = useRef<(HTMLInputElement | null)[]>([]);

  // Đã vào bàn rồi thì bỏ qua màn hình này.
  useEffect(() => {
    api
      .layTrangThaiPhien(maQr)
      .then((p) => p.daVaoBan && navigate(`/ban/${maQr}/gio-hang`, { replace: true }))
      .catch(() => {});
  }, [maQr, navigate]);

  // Đồng hồ đếm ngược khi bị khoá.
  useEffect(() => {
    if (!khoaDen) return undefined;
    const capNhat = () => {
      const con = (khoaDen - Date.now()) / 1000;
      if (con <= 0) {
        setKhoaDen(null);
        setThongBao(null);
      }
      setGiayConLai(con);
    };
    capNhat();
    const dongHo = setInterval(capNhat, 1000);
    return () => clearInterval(dongHo);
  }, [khoaDen]);

  function nhapChuSo(viTri: number, giaTri: string) {
    let so = giaTri.replace(/\D/g, '');
    // Gõ đè vào ô đã có số: ô chứa 2 ký tự (số cũ + số mới) → chỉ giữ số mới.
    if (so.length === 2 && chuSo[viTri]) so = so.replace(chuSo[viTri], '');
    if (so.length > 1) {
      // Dán cả mã vào một ô.
      const moi = so.slice(0, DO_DAI_MA).split('');
      setChuSo([...moi, ...Array<string>(DO_DAI_MA - moi.length).fill('')]);
      oNhap.current[Math.min(moi.length, DO_DAI_MA - 1)]?.focus();
      return;
    }
    const moi = [...chuSo];
    moi[viTri] = so;
    setChuSo(moi);
    if (so && viTri < DO_DAI_MA - 1) oNhap.current[viTri + 1]?.focus();
  }

  function bamPhim(viTri: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !chuSo[viTri] && viTri > 0) oNhap.current[viTri - 1]?.focus();
    if (e.key === 'Enter') void xacNhan();
  }

  const ma = chuSo.join('');
  const dangBiKhoa = khoaDen !== null;

  async function xacNhan() {
    if (ma.length !== DO_DAI_MA || dangGui || dangBiKhoa) return;
    setDangGui(true);
    setThongBao(null);
    try {
      await api.vaoBan(maQr, ma);
      navigate(`/ban/${maQr}/gio-hang`, { replace: true });
    } catch (e) {
      // Mỗi mã lỗi trong hợp đồng API ứng với một câu thông báo.
      const chiTiet = chiTietLoi<{ soLanConLai: number; khoaDen: string }>(e);
      const code = maLoi(e);
      if (code === 'SAI_MA') setThongBao(t('m02.saiMa', { so: chiTiet.soLanConLai }));
      else if (code === 'DANG_BI_KHOA' && chiTiet.khoaDen) setKhoaDen(new Date(chiTiet.khoaDen).getTime());
      else if (code === 'BAN_CHUA_MO') setThongBao(t('m02.banChuaMo'));
      else setThongBao(t('m02.matKetNoi'));
      setChuSo(RONG());
      oNhap.current[0]?.focus();
    } finally {
      setDangGui(false);
    }
  }

  return (
    <KhungTrang tieuDe={t('m02.tieuDe')} quayLaiVe={`/ban/${maQr}`}>
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="text-sm text-slate-600">{t('m02.huongDan')}</p>
        <div className="flex gap-2">
          {chuSo.map((c, i) => (
            <input
              key={i}
              ref={(el) => {
                oNhap.current[i] = el;
              }}
              value={c}
              onChange={(e) => nhapChuSo(i, e.target.value)}
              onKeyDown={(e) => bamPhim(i, e)}
              inputMode="numeric" // điện thoại bật bàn phím số
              autoComplete="one-time-code"
              maxLength={DO_DAI_MA} // cho phép dán cả mã; nhapChuSo tự tách
              disabled={dangBiKhoa}
              aria-label={`Chữ số ${i + 1}`}
              autoFocus={i === 0}
              className="h-12 w-10 rounded-lg border border-slate-300 bg-white text-center text-xl font-semibold focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:bg-slate-100"
            />
          ))}
        </div>
      </div>

      {dangBiKhoa && <ThongBao loai="loi">{t('m02.biKhoa', { thoiGian: dinhDangDemNguoc(giayConLai) })}</ThongBao>}
      {!dangBiKhoa && thongBao && <ThongBao loai="loi">{thongBao}</ThongBao>}

      <div className="px-6 pt-2">
        <Button className="w-full py-3" onClick={xacNhan} disabled={ma.length !== DO_DAI_MA || dangGui || dangBiKhoa}>
          {dangGui ? t('m02.dangKiemTra') : t('m02.xacNhan')}
        </Button>
      </div>
    </KhungTrang>
  );
}
