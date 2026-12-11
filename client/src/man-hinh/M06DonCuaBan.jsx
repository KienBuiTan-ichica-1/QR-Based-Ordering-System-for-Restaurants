// M06 – ĐƠN CỦA BÀN VÀ CHỐT ĐƠN (U005, U010; B-05 + B-07)
//
// - Hiện TẤT CẢ đơn của bàn (mọi điện thoại cùng bàn đều thấy giống nhau).
// - Trạng thái từng món cập nhật TRỰC TIẾP qua Socket.IO: Chờ → Đang làm → Xong, hoặc Đã huỷ kèm lý do.
// - Tạm tính KHÔNG tính món đã huỷ.
// - Nút Gọi thêm (→ M01) và Chốt đơn (hỏi xác nhận trước) → M07 Thanh toán.
// - Bị thu hồi quyền (thu ngân cấp mã mới / đóng phiên) → về M02 nhập mã.
//
// Cách cập nhật khi có sự kiện realtime: tải lại cả danh sách đơn (đơn giản, luôn đúng),
// thay vì tự sửa từng món trong state (dễ lệch nếu lỡ mất một sự kiện).
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useRealtimePhien } from '../realtime/useRealtimePhien.js'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien } from '../tienIch.js'

export default function M06DonCuaBan() {
  const { maBan } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation() // M03 gửi kèm { maDon } khi chuyển sang đây

  const [duLieu, setDuLieu] = useState(null) // { tenBan, trangThaiPhien, don[] }
  const [thongBao, setThongBao] = useState(null)
  const [loi, setLoi] = useState(null)
  const [dangChot, setDangChot] = useState(false)
  const [hoiChot, setHoiChot] = useState(false)
  // Thu ngân xác nhận thanh toán → server phát hoa_don:cap_nhat rồi NGAY SAU ĐÓ phien:thu_hoi (PA3 6.4).
  // Cờ này để khi đã chuyển sang lời cảm ơn thì bỏ qua phien:thu_hoi, không đẩy khách về M02.
  const daThanhToan = useRef(false)

  const veNhapMa = useCallback(
    () => navigate(`/ban/${maBan}/nhap-ma`, { replace: true, state: { biThuHoi: true } }),
    [maBan, navigate],
  )

  const taiLai = useCallback(() => {
    api
      .layDonCuaBan(maBan, i18n.language)
      .then((d) => {
        setDuLieu(d)
        setLoi(null)
      })
      .catch((e) => {
        if (e.loi === 'PHIEN_KHONG_HOP_LE') return veNhapMa()
        setLoi(e.loi === 'MAT_KET_NOI' ? t('chung.matKetNoi') : t('chung.loiKhac'))
      })
  }, [maBan, i18n.language, veNhapMa, t])

  useEffect(taiLai, [taiLai])

  const ketNoi = useRealtimePhien(maBan, {
    'mon:doi_trang_thai': (d) => {
      if (d?.trangThai === 'Huy') setThongBao(t('m06.monHuyMoi'))
      taiLai()
    },
    'don:moi': taiLai, // người khác cùng bàn vừa gửi đơn
    'hoa_don:cap_nhat': (d) => {
      if (d?.trangThai === 'DaThanhToan' && d.maHoaDon) {
        daThanhToan.current = true
        navigate(`/ban/${maBan}/thanh-toan/${d.maHoaDon}`, { replace: true })
      } else taiLai() // vd thu ngân mở lại phiên
    },
    'phien:thu_hoi': () => !daThanhToan.current && veNhapMa(),
    ketNoiLai: taiLai,
  })

  async function chotDon() {
    setHoiChot(false)
    setDangChot(true)
    try {
      const hoaDon = await api.chotDon(maBan) // PA3: chốt xong trả về hoá đơn vừa tạo
      navigate(`/ban/${maBan}/thanh-toan/${hoaDon.maHoaDon}`)
    } catch (e) {
      if (e.loi === 'PHIEN_KHONG_HOP_LE') return veNhapMa()
      setThongBao(
        e.loi === 'CHUA_CO_MON' ? t('m06.chuaCoMon') : e.loi === 'MAT_KET_NOI' ? t('chung.matKetNoi') : t('chung.loiKhac'),
      )
    } finally {
      setDangChot(false)
    }
  }

  const tatCaMon = duLieu ? duLieu.don.flatMap((d) => d.mon) : []
  const tamTinh = tatCaMon.filter((m) => m.trangThai !== 'Huy').reduce((s, m) => s + m.donGiaLucDat * m.soLuong, 0)
  const daChot = duLieu?.trangThaiPhien === 'DaChot'
  const gio = (iso) =>
    new Date(iso).toLocaleTimeString(i18n.language === 'en' ? 'en-GB' : 'vi-VN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="trang co-thanh-duoi">
      <ThanhTieuDe tieuDe={duLieu ? `${t('m06.tieuDe')} · ${duLieu.tenBan}` : t('m06.tieuDe')} quayLaiVe={`/ban/${maBan}`} />

      <p className={`trang-thai-ket-noi ${ketNoi}`}>{t(`ketNoi.${ketNoi}`)}</p>
      {state?.maDon && <p className="thong-bao thanh-cong khung-le">{t('m06.daGui', { maDon: state.maDon })}</p>}
      {thongBao && <p className="thong-bao loi khung-le">{thongBao}</p>}
      {loi && (
        <p className="thong-bao loi khung-le">
          {loi} <button className="nut-lien-ket" onClick={taiLai}>{t('chung.thuLai')}</button>
        </p>
      )}
      {!duLieu && !loi && <p className="dang-tai">{t('chung.dangTai')}</p>}

      {duLieu && duLieu.don.length === 0 && <p className="trang-giua">{t('m06.chuaCoDon')}</p>}
      {daChot && <p className="thong-bao khung-le">{t('m06.daChot')}</p>}

      {/* Đơn mới nhất ở trên cùng */}
      {duLieu &&
        [...duLieu.don].reverse().map((don) => (
          <section key={don.maDon} className="khoi-don">
            <h2>{t('m06.don', { maDon: don.maDon, gio: gio(don.thoiGianGui) })}</h2>
            <ul>
              {don.mon.map((m) => (
                <li key={m.maMtd} className={m.trangThai === 'Huy' ? 'mon-don da-huy' : 'mon-don'}>
                  <div className="hang-gia">
                    <span>
                      <strong>{m.soLuong}×</strong> {m.ten}
                    </span>
                    <span className={`nhan-trang-thai tt-${m.trangThai}`}>{t(`trangThaiMon.${m.trangThai}`)}</span>
                  </div>
                  {m.ghiChu && <p className="ghi-chu-mon">“{m.ghiChu}”</p>}
                  {m.trangThai === 'Huy' && m.lyDoHuy && <p className="ly-do-huy">{t('m06.lyDoHuy', { lyDo: m.lyDoHuy })}</p>}
                  <p className="gia-mon">{dinhDangTien(m.donGiaLucDat * m.soLuong)}{t('chung.dong')}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}

      {duLieu && (
        <div className="thanh-duoi thanh-duoi-gui">
          <span>
            {t('m06.tamTinh')}: <strong>{dinhDangTien(tamTinh)}{t('chung.dong')}</strong>
          </span>
          <div className="hang-nut">
            {daChot && duLieu.maHoaDon ? (
              <Link className="nut nut-chinh" to={`/ban/${maBan}/thanh-toan/${duLieu.maHoaDon}`}>{t('m06.xemThanhToan')}</Link>
            ) : daChot ? (
              <span className="ghi-chu-nho">{t('m06.daChot')}</span>
            ) : (
              <>
                <Link className="nut" to={`/ban/${maBan}`}>{t('m06.goiThem')}</Link>
                <button className="nut nut-chinh" disabled={dangChot || tamTinh === 0} onClick={() => setHoiChot(true)}>
                  {dangChot ? t('m06.dangChot') : t('m06.chotDon')}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Hộp hỏi xác nhận trước khi chốt (PA3: "chốt đơn (có xác nhận)") */}
      {hoiChot && (
        <div className="lop-phu" role="dialog" aria-modal="true">
          <div className="hop-thoai">
            <p>{t('m06.xacNhanChot')}</p>
            <div className="hang-nut">
              <button className="nut" onClick={() => setHoiChot(false)}>{t('chung.huy')}</button>
              <button className="nut nut-chinh" onClick={chotDon}>{t('m06.chotDon')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
