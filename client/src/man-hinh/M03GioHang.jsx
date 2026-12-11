// M03 – GIỎ HÀNG VÀ GHI CHÚ (U004; luật B3–B7)
//
// - Sửa số lượng (+/-), ghi chú từng món (tối đa 200 ký tự, có bộ đếm), xoá món.
// - Gửi đơn kèm maYeuCau để CHỐNG GỬI TRÙNG (B5) — xem giải thích ở hàm guiDon.
// - Xử lý các lỗi server trả về theo hợp đồng API:
//     409 GIA_DOI           → cập nhật giá mới, bắt khách xem lại rồi gửi lại
//     422 MON_KHONG_CON     → tô đỏ món đã hết, bắt khách xoá
//     403 PHIEN_KHONG_HOP_LE → đưa về M02 nhập lại mã
//     409 PHIEN_DA_CHOT     → bàn đã chốt, không gọi thêm được
//     mất mạng              → cho bấm gửi lại, KHÔNG tạo đơn trùng
//
// Tên món lấy theo ngôn ngữ ĐANG CHỌN (tra trong thực đơn), giỏ chỉ lưu tên lúc thêm để dự phòng.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useThucDon } from '../api/useThucDon.js'
import { GHI_CHU_TOI_DA, useGioHang } from '../gio-hang/GioHangContext.jsx'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien, taoMaYeuCau } from '../tienIch.js'

export default function M03GioHang() {
  const { maBan } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const gioHang = useGioHang()
  const { timMon } = useThucDon()

  const [dangGui, setDangGui] = useState(false)
  const [thongBao, setThongBao] = useState(null)

  // maYeuCau của LẦN GỬI HIỆN TẠI. Dùng useRef (không phải useState) vì
  // đổi giá trị này không cần vẽ lại màn hình.
  const maYeuCau = useRef(null)

  // Nội dung giỏ thay đổi → đây là một đơn KHÁC → phải dùng mã mới.
  // (Nếu giữ mã cũ, server sẽ tưởng là gửi lại đơn cũ và bỏ qua thay đổi.)
  useEffect(() => {
    maYeuCau.current = null
  }, [gioHang.dsMon])

  // Thiết bị chưa vào bàn mà mở thẳng trang này → đưa về M02.
  useEffect(() => {
    api.layTrangThaiPhien(maBan).then((p) => {
      if (!p.daVaoBan) navigate(`/ban/${maBan}/nhap-ma`, { replace: true })
    }).catch(() => {})
  }, [maBan, navigate])

  const coMonKhongCon = gioHang.dsMon.some((m) => m.khongCon)

  async function guiDon() {
    // Chặn bấm liên tục: đang gửi thì bỏ qua (lớp bảo vệ thứ nhất).
    if (dangGui || gioHang.dsMon.length === 0 || coMonKhongCon) return

    // Lớp bảo vệ thứ hai, quan trọng hơn: maYeuCau.
    // Mã chỉ được tạo MỘT LẦN cho một nội dung giỏ. Nếu mạng chậm, request đầu
    // thật ra đã tới server nhưng khách không nhận được trả lời và bấm gửi lại,
    // thì lần gửi lại mang ĐÚNG mã cũ → server nhận ra và không tạo đơn thứ hai.
    if (!maYeuCau.current) maYeuCau.current = taoMaYeuCau()

    setDangGui(true)
    setThongBao(null)
    try {
      const dsMon = gioHang.dsMon.map((m) => ({
        maMon: m.maMon,
        soLuong: m.soLuong,
        ghiChu: m.ghiChu.trim(),
        giaKhachThay: m.gia, // để server phát hiện giá đã đổi (B4)
      }))
      const { maDon } = await api.guiDon(maYeuCau.current, dsMon, Number(maBan))
      gioHang.lamTrong()
      navigate(`/ban/${maBan}/don`, { state: { maDon } })
    } catch (e) {
      switch (e.loi) {
        case 'GIA_DOI':
          gioHang.capNhatGia(e.duLieu.giaMoi)
          setThongBao(t('m03.giaDoi'))
          break
        case 'MON_KHONG_CON':
          gioHang.danhDauKhongCon(e.duLieu.maMon)
          setThongBao(t('m03.monKhongCon'))
          break
        case 'PHIEN_KHONG_HOP_LE':
          navigate(`/ban/${maBan}/nhap-ma`, { replace: true })
          break
        case 'PHIEN_DA_CHOT':
          setThongBao(t('m03.phienDaChot'))
          break
        case 'GUI_QUA_NHANH':
          setThongBao(t('m03.guiQuaNhanh'))
          break
        case 'MAT_KET_NOI':
          // Giữ nguyên maYeuCau để lần bấm lại không tạo đơn trùng.
          setThongBao(t('m03.matKetNoi'))
          break
        default:
          setThongBao(t('m03.loiKhac'))
      }
    } finally {
      setDangGui(false)
    }
  }

  if (gioHang.dsMon.length === 0) {
    return (
      <div className="trang">
        <ThanhTieuDe tieuDe={t('m03.tieuDe')} quayLaiVe={`/ban/${maBan}`} />
        <div className="noi-dung trang-giua">
          <p>{t('m03.trong')}</p>
          <Link className="nut nut-chinh" to={`/ban/${maBan}`}>{t('m03.xemThucDon')}</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="trang co-thanh-duoi">
      <ThanhTieuDe tieuDe={t('m03.tieuDe')} quayLaiVe={`/ban/${maBan}`} />

      <ul className="ds-gio">
        {gioHang.dsMon.map((m) => (
          <li key={m.maMon} className={m.khongCon ? 'mon-gio khong-con' : 'mon-gio'}>
            <div className="hang-gia">
              <strong>{timMon(m.maMon)?.ten ?? m.ten}</strong>
              <span>{dinhDangTien(m.gia * m.soLuong)}{t('chung.dong')}</span>
            </div>
            <div className="hang-gia">
              <div className="dem-so-luong">
                <button onClick={() => gioHang.doiSoLuong(m.maMon, -1)} aria-label="-">−</button>
                <span>{m.soLuong}</span>
                <button onClick={() => gioHang.doiSoLuong(m.maMon, +1)} aria-label="+">+</button>
              </div>
              <button className="nut-lien-ket" onClick={() => gioHang.xoa(m.maMon)}>{t('m03.xoa')}</button>
            </div>
            <textarea
              value={m.ghiChu}
              onChange={(e) => gioHang.doiGhiChu(m.maMon, e.target.value)}
              placeholder={t('m03.ghiChu')}
              maxLength={GHI_CHU_TOI_DA}
              rows={2}
            />
            <div className="dem-ky-tu">{m.ghiChu.length}/{GHI_CHU_TOI_DA}</div>
          </li>
        ))}
      </ul>

      {thongBao && <p className="thong-bao loi khung-le">{thongBao}</p>}

      <div className="thanh-duoi thanh-duoi-gui">
        <span>{t('m03.tamTinh')}: <strong>{dinhDangTien(gioHang.tamTinh)}{t('chung.dong')}</strong></span>
        <button className="nut nut-chinh" onClick={guiDon} disabled={dangGui || coMonKhongCon}>
          {dangGui ? t('m03.dangGui') : t('m03.guiDon')}
        </button>
      </div>
    </div>
  )
}
