import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { api, maLoi, type HinhThucTt, type HoaDon } from '../../khach/api';
import { useRealtimePhien } from '../../khach/realtime';
import { ChiBaoKetNoi, KhungTrang, ThongBao } from '../../khach/thanh-phan/KhungTrang';
import { LOP } from '../../khach/thanh-phan/lop';
import { dinhDangTien } from '../../khach/tien-ich';
import { taoNoiDungVietQR, tenHienThiNganHang, timMaBin } from '../../khach/viet-qr';

/**
 * M07 – THANH TOÁN (U010; B-05)
 *
 * - Hiện mã hoá đơn, tổng tiền; khách chọn Tiền mặt hoặc Chuyển khoản.
 * - Chuyển khoản: QR VietQR (tài khoản + số tiền + mã hoá đơn) và nút "Tôi đã chuyển khoản".
 *   Hệ thống KHÔNG tự biết tiền đã về: nút này chỉ BÁO thu ngân; thu ngân kiểm tra rồi xác nhận ở M10.
 * - Thu ngân xác nhận → server phát hoa_don:cap_nhat → chuyển sang lời cảm ơn.
 * - Thu ngân mở lại phiên → hoá đơn "Đã huỷ" → quay về M06 để gọi thêm.
 * - Đường dẫn có mã hoá đơn vì API PA3 làm việc theo mã hoá đơn, và để sau khi phiên đóng khách
 *   vẫn mở lại được trang cảm ơn.
 * - Tài khoản nhận tiền lấy từ bản sao trong hoá đơn lúc chốt (snapshot_*), không lấy tài khoản
 *   hiện tại, để quản lý đổi tài khoản giữa chừng không làm khách chuyển nhầm.
 */
export function M07ThanhToanPage() {
  const { maQr = '', maHoaDon: maHoaDonUrl = '' } = useParams();
  const maHoaDon = Number(maHoaDonUrl);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [hoaDon, setHoaDon] = useState<HoaDon | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState(false);

  const veNhapMa = useCallback(
    () => navigate(`/ban/${maQr}/nhap-ma`, { replace: true, state: { biThuHoi: true } }),
    [maQr, navigate],
  );

  const xuLyLoi = useCallback(
    (e: unknown) => {
      const code = maLoi(e);
      if (code === 'PHIEN_KHONG_HOP_LE') return veNhapMa();
      if (code === 'KHONG_TIM_THAY') return navigate(`/ban/${maQr}/don`, { replace: true }); // mã hoá đơn sai
      setLoi(code === 'MAT_KET_NOI' ? t('chung.matKetNoi') : t('chung.loiKhac'));
    },
    [maQr, navigate, t, veNhapMa],
  );

  const taiLai = useCallback(() => {
    api
      .layHoaDon(maHoaDon)
      .then((hd) => {
        setLoi(null);
        // Thu ngân mở lại phiên: hoá đơn này bỏ, khách gọi thêm được.
        if (hd.trangThai === 'DaHuy') navigate(`/ban/${maQr}/don`, { replace: true });
        else setHoaDon(hd);
      })
      .catch(xuLyLoi);
  }, [maQr, maHoaDon, navigate, xuLyLoi]);

  useEffect(taiLai, [taiLai]);

  const daXong = hoaDon?.trangThai === 'DaThanhToan';
  const ketNoi = useRealtimePhien(
    maQr,
    {
      'hoa_don:cap_nhat': taiLai,
      // Phiên bị thu hồi: nếu vì đã thanh toán xong thì ở lại xem lời cảm ơn, còn không thì về M02.
      // (Không dựa vào daXong vì hoa_don:cap_nhat và phien:thu_hoi đến gần như cùng lúc.)
      'phien:thu_hoi': () =>
        api
          .layHoaDon(maHoaDon)
          .then((hd) => (hd.trangThai === 'DaThanhToan' ? setHoaDon(hd) : veNhapMa()))
          .catch(veNhapMa),
      ketNoiLai: taiLai,
    },
    { batDau: !daXong }, // thanh toán xong thì không cần nghe nữa
  );

  async function thucHien(viec: () => Promise<HoaDon>) {
    setDangGui(true);
    setLoi(null);
    try {
      setHoaDon(await viec());
    } catch (e) {
      xuLyLoi(e);
    } finally {
      setDangGui(false);
    }
  }

  if (!hoaDon) {
    return (
      <KhungTrang tieuDe={t('m07.tieuDe')} quayLaiVe={`/ban/${maQr}/don`}>
        {loi ? (
          <ThongBao loai="loi">
            {loi}{' '}
            <button className={LOP.lienKet} onClick={taiLai}>
              {t('chung.thuLai')}
            </button>
          </ThongBao>
        ) : (
          <p className="p-6 text-center text-sm text-slate-500">{t('chung.dangTai')}</p>
        )}
      </KhungTrang>
    );
  }

  // ---- Lời cảm ơn ----
  if (daXong) {
    return (
      <KhungTrang tieuDe={t('m07.tieuDe')}>
        <div className="flex flex-col items-center gap-3 p-8 text-center">
          <div className="text-6xl" aria-hidden="true">
            🎉
          </div>
          <h2 className="text-xl font-bold text-slate-900">{t('m07.camOn')}</h2>
          <p className="text-sm text-slate-600">{t('m07.camOnChiTiet', { ma: hoaDon.maHoaDon })}</p>
          <p className="text-2xl font-bold text-brand-700">
            {dinhDangTien(hoaDon.tongTien)}
            {t('chung.dong')}
          </p>
        </div>
      </KhungTrang>
    );
  }

  const ck = hoaDon.hinhThucTt === 'ChuyenKhoan' && hoaDon.snapshotSoTaiKhoan;
  const maBin = timMaBin(hoaDon.snapshotNganHang);
  const noiDungCK = `HD${hoaDon.maHoaDon}`;
  const qr =
    ck && maBin
      ? taoNoiDungVietQR({ maNganHang: maBin, soTaiKhoan: hoaDon.snapshotSoTaiKhoan!, soTien: hoaDon.tongTien, noiDung: noiDungCK })
      : null;
  const HINH_THUC: { ma: HinhThucTt; nhan: string }[] = [
    { ma: 'TienMat', nhan: `💵 ${t('m07.tienMat')}` },
    { ma: 'ChuyenKhoan', nhan: `🏦 ${t('m07.chuyenKhoan')}` },
  ];

  return (
    <KhungTrang tieuDe={t('m07.tieuDe')} quayLaiVe={`/ban/${maQr}/don`}>
      <ChiBaoKetNoi ketNoi={ketNoi} />
      <div className="flex flex-col gap-4 p-3">
        <div className={`${LOP.the} flex flex-col items-center gap-1 py-5`}>
          <span className="text-sm text-slate-500">{t('m07.maHoaDon', { ma: hoaDon.maHoaDon })}</span>
          <span className="text-sm text-slate-500">{t('m07.tongTien')}</span>
          <strong className="text-3xl font-bold text-brand-700">
            {dinhDangTien(hoaDon.tongTien)}
            {t('chung.dong')}
          </strong>
        </div>

        <h2 className="text-sm font-semibold text-slate-800">{t('m07.chonHinhThuc')}</h2>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {HINH_THUC.map(({ ma, nhan }) => (
            <button
              key={ma}
              role="radio"
              aria-checked={hoaDon.hinhThucTt === ma}
              disabled={dangGui || hoaDon.daBaoDaChuyenKhoan}
              onClick={() => thucHien(() => api.chonHinhThuc(maHoaDon, ma))}
              className={`rounded-xl border-2 px-3 py-4 text-sm font-medium disabled:opacity-60 ${
                hoaDon.hinhThucTt === ma ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {nhan}
            </button>
          ))}
        </div>

        {hoaDon.hinhThucTt === 'TienMat' && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t('m07.huongDanTienMat')}
          </p>
        )}

        {ck && (
          <div className={`${LOP.the} flex flex-col items-center gap-3`}>
            {qr ? (
              <>
                <p className="text-center text-sm text-slate-600">{t('m07.huongDanQR')}</p>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                  <QRCodeSVG value={qr} size={220} level="M" marginSize={2} title="VietQR" />
                </div>
              </>
            ) : (
              <p className="text-center text-sm text-slate-600">{t('m07.khongCoQR')}</p>
            )}
            <dl className="grid w-full grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-slate-500">{t('m07.nganHang')}</dt>
              <dd className="font-medium">{tenHienThiNganHang(hoaDon.snapshotNganHang)}</dd>
              <dt className="text-slate-500">{t('m07.soTaiKhoan')}</dt>
              <dd className="font-mono font-medium">{hoaDon.snapshotSoTaiKhoan}</dd>
              <dt className="text-slate-500">{t('m07.chuTaiKhoan')}</dt>
              <dd className="font-medium">{hoaDon.snapshotTenChu}</dd>
              <dt className="text-slate-500">{t('m07.noiDung')}</dt>
              <dd className="font-mono font-medium">{noiDungCK}</dd>
            </dl>
            {hoaDon.daBaoDaChuyenKhoan ? (
              <p className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {t('m07.choXacNhan')}
              </p>
            ) : (
              <Button className="w-full py-3" disabled={dangGui} onClick={() => thucHien(() => api.baoDaChuyenKhoan(maHoaDon))}>
                {dangGui ? t('m07.dangGui') : t('m07.daChuyenKhoan')}
              </Button>
            )}
          </div>
        )}

        {loi && <ThongBao loai="loi">{loi}</ThongBao>}
      </div>
    </KhungTrang>
  );
}
