// M07 – THANH TOÁN (U010; B-05)
//
// - Hiện mã hoá đơn, tổng tiền; khách chọn Tiền mặt hoặc Chuyển khoản.
// - Chuyển khoản: hiện QR VietQR (tài khoản + số tiền + mã hoá đơn) và nút "Tôi đã chuyển khoản".
//   Hệ thống KHÔNG tự biết tiền đã về: nút này chỉ BÁO cho thu ngân, thu ngân kiểm tra app ngân hàng
//   rồi bấm xác nhận ở M10.
// - Thu ngân xác nhận → server phát "hoa_don:cap_nhat" → màn hình chuyển sang lời cảm ơn.
// - Thu ngân mở lại phiên → hoá đơn "Đã huỷ" → quay về M06 để gọi thêm.
// - Đường dẫn có mã hoá đơn (/ban/3/thanh-toan/5001) vì API PA3 làm việc theo mã hoá đơn,
//   và để sau khi phiên đóng khách vẫn mở lại được trang cảm ơn (GET /api/hoa-don/{id} chỉ đọc).
// - Tài khoản nhận tiền lấy từ bản sao lưu trong hoá đơn lúc chốt (snapshot_*), không lấy tài khoản
//   hiện tại, để quản lý đổi tài khoản giữa chừng không làm khách chuyển nhầm.
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { api } from '../api'
import { useRealtimePhien } from '../realtime/useRealtimePhien.js'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien } from '../tienIch.js'
import { taoNoiDungVietQR, tenHienThiNganHang, timMaBin } from '../vietQR.js'

export default function M07ThanhToan() {
  const { maBan, maHoaDon } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [hoaDon, setHoaDon] = useState(null)
  const [loi, setLoi] = useState(null)
  const [dangGui, setDangGui] = useState(false)

  const veNhapMa = useCallback(
    () => navigate(`/ban/${maBan}/nhap-ma`, { replace: true, state: { biThuHoi: true } }),
    [maBan, navigate],
  )

  const xuLyLoi = useCallback(
    (e) => {
      if (e.loi === 'PHIEN_KHONG_HOP_LE') return veNhapMa()
      if (e.loi === 'KHONG_TIM_THAY') return navigate(`/ban/${maBan}/don`, { replace: true }) // mã hoá đơn sai
      setLoi(e.loi === 'MAT_KET_NOI' ? t('chung.matKetNoi') : t('chung.loiKhac'))
    },
    [maBan, navigate, t, veNhapMa],
  )

  const taiLai = useCallback(() => {
    api
      .layHoaDon(maHoaDon)
      .then((hd) => {
        setLoi(null)
        if (hd.trangThai === 'DaHuy') {
          // Thu ngân mở lại phiên: hoá đơn này bỏ, khách gọi thêm được.
          navigate(`/ban/${maBan}/don`, { replace: true })
          return
        }
        setHoaDon(hd)
      })
      .catch(xuLyLoi)
  }, [maBan, maHoaDon, navigate, xuLyLoi])

  useEffect(taiLai, [taiLai])

  const daXong = hoaDon?.trangThai === 'DaThanhToan'
  const ketNoi = useRealtimePhien(
    maBan,
    {
      'hoa_don:cap_nhat': taiLai,
      // Phiên bị thu hồi: nếu là vì đã thanh toán xong thì ở lại xem lời cảm ơn, còn không thì về M02.
      // (Không dựa vào biến daXong vì hoa_don:cap_nhat và phien:thu_hoi đến gần như cùng lúc.)
      'phien:thu_hoi': () =>
        api
          .layHoaDon(maHoaDon)
          .then((hd) => (hd.trangThai === 'DaThanhToan' ? setHoaDon(hd) : veNhapMa()))
          .catch(veNhapMa),
      ketNoiLai: taiLai,
    },
    { batDau: !daXong }, // đã thanh toán xong thì không cần nghe nữa
  )

  async function thucHien(viec) {
    setDangGui(true)
    setLoi(null)
    try {
      setHoaDon(await viec())
    } catch (e) {
      xuLyLoi(e)
    } finally {
      setDangGui(false)
    }
  }

  if (!hoaDon) {
    return (
      <div className="trang">
        <ThanhTieuDe tieuDe={t('m07.tieuDe')} quayLaiVe={`/ban/${maBan}/don`} />
        {loi ? (
          <p className="thong-bao loi khung-le">
            {loi} <button className="nut-lien-ket" onClick={taiLai}>{t('chung.thuLai')}</button>
          </p>
        ) : (
          <p className="dang-tai">{t('chung.dangTai')}</p>
        )}
      </div>
    )
  }

  // ---- Lời cảm ơn (M07T) ----
  if (daXong) {
    return (
      <div className="trang">
        <ThanhTieuDe tieuDe={t('m07.tieuDe')} />
        <div className="noi-dung trang-giua cam-on">
          <div className="bieu-tuong-lon" aria-hidden="true">🎉</div>
          <h2>{t('m07.camOn')}</h2>
          <p>{t('m07.camOnChiTiet', { ma: hoaDon.maHoaDon })}</p>
          <p className="tong-tien-lon">{dinhDangTien(hoaDon.tongTien)}{t('chung.dong')}</p>
        </div>
      </div>
    )
  }

  const ck = hoaDon.hinhThucTt === 'ChuyenKhoan' && hoaDon.snapshotSoTaiKhoan
  const maBin = timMaBin(hoaDon.snapshotNganHang)
  const noiDungCK = `HD${hoaDon.maHoaDon}`
  const qr =
    ck && maBin
      ? taoNoiDungVietQR({ maNganHang: maBin, soTaiKhoan: hoaDon.snapshotSoTaiKhoan, soTien: hoaDon.tongTien, noiDung: noiDungCK })
      : null

  return (
    <div className="trang">
      <ThanhTieuDe tieuDe={t('m07.tieuDe')} quayLaiVe={`/ban/${maBan}/don`} />
      <p className={`trang-thai-ket-noi ${ketNoi}`}>{t(`ketNoi.${ketNoi}`)}</p>

      <div className="noi-dung">
        <div className="the-hoa-don">
          <span>{t('m07.maHoaDon', { ma: hoaDon.maHoaDon })}</span>
          <span>{t('m07.tongTien')}</span>
          <strong className="tong-tien-lon">{dinhDangTien(hoaDon.tongTien)}{t('chung.dong')}</strong>
        </div>

        <h2 className="tieu-de-nho">{t('m07.chonHinhThuc')}</h2>
        <div className="hang-chon" role="radiogroup">
          {['TienMat', 'ChuyenKhoan'].map((ht) => (
            <button
              key={ht}
              role="radio"
              aria-checked={hoaDon.hinhThucTt === ht}
              className={hoaDon.hinhThucTt === ht ? 'chip-lon dang-chon' : 'chip-lon'}
              disabled={dangGui || hoaDon.daBaoDaChuyenKhoan}
              onClick={() => thucHien(() => api.chonHinhThuc(maHoaDon, ht))}
            >
              {ht === 'TienMat' ? `💵 ${t('m07.tienMat')}` : `🏦 ${t('m07.chuyenKhoan')}`}
            </button>
          ))}
        </div>

        {hoaDon.hinhThucTt === 'TienMat' && <p className="thong-bao">{t('m07.huongDanTienMat')}</p>}

        {ck && (
          <div className="khoi-qr">
            {qr ? (
              <>
                <p>{t('m07.huongDanQR')}</p>
                <div className="nen-qr">
                  <QRCodeSVG value={qr} size={220} level="M" marginSize={2} title="VietQR" />
                </div>
              </>
            ) : (
              <p>{t('m07.khongCoQR')}</p>
            )}
            <dl className="thong-tin-ck">
              <dt>{t('m07.nganHang')}</dt>
              <dd>{tenHienThiNganHang(hoaDon.snapshotNganHang)}</dd>
              <dt>{t('m07.soTaiKhoan')}</dt>
              <dd>{hoaDon.snapshotSoTaiKhoan}</dd>
              <dt>{t('m07.chuTaiKhoan')}</dt>
              <dd>{hoaDon.snapshotTenChu}</dd>
              <dt>{t('m07.noiDung')}</dt>
              <dd>{noiDungCK}</dd>
            </dl>
            {hoaDon.daBaoDaChuyenKhoan ? (
              <p className="thong-bao thanh-cong">{t('m07.choXacNhan')}</p>
            ) : (
              <button
                className="nut nut-chinh nut-rong"
                disabled={dangGui}
                onClick={() => thucHien(() => api.baoDaChuyenKhoan(maHoaDon))}
              >
                {dangGui ? t('m07.dangGui') : t('m07.daChuyenKhoan')}
              </button>
            )}
          </div>
        )}

        {loi && <p className="thong-bao loi">{loi}</p>}
      </div>
    </div>
  )
}
