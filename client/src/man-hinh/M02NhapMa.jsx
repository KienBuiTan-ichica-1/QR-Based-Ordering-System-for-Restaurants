// M02 – NHẬP MÃ VÀO BÀN (U003; luật A3–A8)
//
// - 6 ô, mỗi ô một chữ số. Gõ xong ô này tự nhảy sang ô sau,
//   Backspace ở ô trống thì lùi về ô trước, dán cả 6 số một lần cũng được.
// - Sai mã: báo số lần còn lại (server tính, giao diện chỉ hiển thị).
// - Sai 5 lần: server khoá 5 phút → hiện đồng hồ đếm ngược, khoá nút Xác nhận.
// - Đúng mã: sang M03 Giỏ hàng.
//
// LƯU Ý: việc đếm số lần sai và khoá là do SERVER quyết định (Người A làm).
// Giao diện không tự đếm, vì khách có thể tải lại trang để "xoá" bộ đếm phía trình duyệt.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangDemNguoc } from '../tienIch.js'

const DO_DAI_MA = 6

export default function M02NhapMa() {
  const { maBan } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation() // M06/M07 gửi { biThuHoi: true } khi thu ngân đổi mã

  const [chuSo, setChuSo] = useState(Array(DO_DAI_MA).fill(''))
  const [dangGui, setDangGui] = useState(false)
  const [thongBao, setThongBao] = useState(state?.biThuHoi ? t('m02.biThuHoi') : null) // chuỗi lỗi đang hiển thị
  const [khoaDen, setKhoaDen] = useState(null) // thời điểm hết khoá (ms), null = không khoá
  const [giayConLai, setGiayConLai] = useState(0)
  const oNhap = useRef([]) // tham chiếu tới 6 thẻ <input> để chuyển con trỏ

  // Đã vào bàn rồi thì bỏ qua màn hình này.
  useEffect(() => {
    api.layTrangThaiPhien(maBan).then((p) => {
      if (p.daVaoBan) navigate(`/ban/${maBan}/gio-hang`, { replace: true })
    }).catch(() => {})
  }, [maBan, navigate])

  // Đồng hồ đếm ngược khi bị khoá.
  useEffect(() => {
    if (!khoaDen) return
    const capNhat = () => {
      const con = (khoaDen - Date.now()) / 1000
      if (con <= 0) {
        setKhoaDen(null)
        setThongBao(null)
      }
      setGiayConLai(con)
    }
    capNhat()
    const dongHo = setInterval(capNhat, 1000)
    return () => clearInterval(dongHo) // dọn dẹp khi rời màn hình
  }, [khoaDen])

  function nhapChuSo(viTri, giaTri) {
    let so = giaTri.replace(/\D/g, '') // chỉ giữ chữ số
    // Gõ đè vào ô đã có số: ô chứa 2 ký tự (số cũ + số mới) → chỉ giữ số mới.
    if (so.length === 2 && chuSo[viTri]) so = so.replace(chuSo[viTri], '')
    if (so.length > 1) {
      // Trường hợp dán cả mã vào một ô.
      const moi = so.slice(0, DO_DAI_MA).split('')
      setChuSo([...moi, ...Array(DO_DAI_MA - moi.length).fill('')])
      oNhap.current[Math.min(moi.length, DO_DAI_MA - 1)]?.focus()
      return
    }
    const moi = [...chuSo]
    moi[viTri] = so
    setChuSo(moi)
    if (so && viTri < DO_DAI_MA - 1) oNhap.current[viTri + 1].focus()
  }

  function bamPhim(viTri, e) {
    if (e.key === 'Backspace' && !chuSo[viTri] && viTri > 0) oNhap.current[viTri - 1].focus()
    if (e.key === 'Enter') xacNhan()
  }

  const ma = chuSo.join('')
  const dangBiKhoa = khoaDen !== null

  async function xacNhan() {
    if (ma.length !== DO_DAI_MA || dangGui || dangBiKhoa) return
    setDangGui(true)
    setThongBao(null)
    try {
      await api.vaoBan(Number(maBan), ma)
      navigate(`/ban/${maBan}/gio-hang`, { replace: true })
    } catch (e) {
      // Mỗi mã lỗi trong hợp đồng API ứng với một câu thông báo.
      if (e.loi === 'SAI_MA') setThongBao(t('m02.saiMa', { so: e.duLieu.soLanConLai }))
      else if (e.loi === 'DANG_BI_KHOA') setKhoaDen(new Date(e.duLieu.khoaDen).getTime())
      else if (e.loi === 'BAN_CHUA_MO') setThongBao(t('m02.banChuaMo'))
      else setThongBao(t('m02.matKetNoi'))
      setChuSo(Array(DO_DAI_MA).fill(''))
      oNhap.current[0]?.focus()
    } finally {
      setDangGui(false)
    }
  }

  return (
    <div className="trang">
      <ThanhTieuDe tieuDe={t('m02.tieuDe')} quayLaiVe={`/ban/${maBan}`} />
      <div className="noi-dung trang-giua">
        <p>{t('m02.huongDan')}</p>

        <div className="o-ma">
          {chuSo.map((c, i) => (
            <input
              key={i}
              ref={(el) => (oNhap.current[i] = el)}
              value={c}
              onChange={(e) => nhapChuSo(i, e.target.value)}
              onKeyDown={(e) => bamPhim(i, e)}
              inputMode="numeric" // điện thoại bật bàn phím số
              autoComplete="one-time-code"
              maxLength={DO_DAI_MA} // cho phép dán cả mã; nhapChuSo tự tách
              disabled={dangBiKhoa}
              aria-label={`Chữ số ${i + 1}`}
              autoFocus={i === 0}
            />
          ))}
        </div>

        {dangBiKhoa && (
          <p className="thong-bao loi">{t('m02.biKhoa', { thoiGian: dinhDangDemNguoc(giayConLai) })}</p>
        )}
        {!dangBiKhoa && thongBao && <p className="thong-bao loi">{thongBao}</p>}

        <button className="nut nut-chinh nut-rong" onClick={xacNhan} disabled={ma.length !== DO_DAI_MA || dangGui || dangBiKhoa}>
          {dangGui ? t('m02.dangKiemTra') : t('m02.xacNhan')}
        </button>
      </div>
    </div>
  )
}
