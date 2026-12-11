// M05 – HỎI ĐÁP VỀ MỘT MÓN (U007; B-09; PA2 F5, F6)
//
// Mở từ nút 💬 trên thẻ món ở M01 hoặc M04: /ban/3/hoi-dap/101 = hỏi về món 101.
// - Đầu trang hiện tên, giá của món đang hỏi. AI chỉ được biết dữ liệu của MÓN NÀY;
//   hỏi chuyện ngoài lề thì AI từ chối lịch sự (luật ở server).
// - Câu hỏi nhanh theo PA2: món là gì, vị, nguyên liệu, mức cay, cách ăn.
// - Câu hỏi dị ứng → câu trả lời cố định "hỏi nhân viên" (F6), không tốn lượt.
// - AI lỗi / hết lượt → hiện mô tả và nguyên liệu có sẵn của món (U007 1a, 3a).
// - Lịch sử lưu trong sessionStorage theo từng món: tải lại trang vẫn còn, đóng tab thì mất
//   (không lưu lâu nội dung khách hỏi — tinh thần N10).
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { useThucDon } from '../api/useThucDon.js'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien } from '../tienIch.js'

const CAU_HOI_TOI_DA = 300

export default function M05HoiDap() {
  const { maBan, maMon } = useParams()
  const { t, i18n } = useTranslation()
  const { thucDon, timMon } = useThucDon()
  const mon = timMon(maMon)
  const khoaLuu = `hoi_dap_ban_${maBan}_mon_${maMon}`

  // Mỗi phần tử: { ai: 'khach'|'ai', noiDung, loai? }   loai: 'ai' | 'di-ung' | 'du-phong' | 'het-luot' | 'loi'
  const [lichSu, setLichSu] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(khoaLuu)) || []
    } catch {
      return []
    }
  })
  const [cauHoi, setCauHoi] = useState('')
  const [dangHoi, setDangHoi] = useState(false)
  const [luot, setLuot] = useState(null)
  const cuoiRef = useRef(null)

  useEffect(() => {
    sessionStorage.setItem(khoaLuu, JSON.stringify(lichSu))
    cuoiRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [khoaLuu, lichSu])

  useEffect(() => {
    api.layLuotAi().then((d) => setLuot(d.soLuotConLai)).catch(() => {})
  }, [])

  async function gui(noiDung) {
    const cau = noiDung.trim()
    if (!cau || dangHoi) return
    setLichSu((cu) => [...cu, { ai: 'khach', noiDung: cau }])
    setCauHoi('')
    setDangHoi(true)
    try {
      const kq = await api.hoiDap(Number(maMon), cau, i18n.language)
      setLuot(kq.soLuotConLai)
      setLichSu((cu) => [...cu, { ai: 'ai', noiDung: kq.traLoi, loai: kq.loai }])
    } catch (e) {
      // Hết lượt: server vẫn gửi kèm thông tin có sẵn của món (traLoi) → hiện như một câu trả lời.
      if (e.loi === 'HET_LUOT_AI' && e.duLieu?.traLoi) {
        setLuot(0)
        setLichSu((cu) => [...cu, { ai: 'ai', noiDung: e.duLieu.traLoi, loai: 'het-luot' }])
        return
      }
      let thongBao = t('chung.loiKhac')
      if (e.loi === 'HET_LUOT_AI') {
        setLuot(0)
        thongBao = t('chung.hetLuotAi')
      } else if (e.loi === 'KHONG_TIM_THAY_MON') thongBao = t('m05.khongCoMon')
      else if (e.loi === 'GUI_QUA_NHANH') thongBao = t('chung.guiQuaNhanh')
      else if (e.loi === 'MAT_KET_NOI') thongBao = t('chung.matKetNoi')
      setLichSu((cu) => [...cu, { ai: 'ai', noiDung: thongBao, loai: 'loi' }])
    } finally {
      setDangHoi(false)
    }
  }

  const goiYNhanh = t('m05.goiYNhanh', { returnObjects: true })
  // Thực đơn đã tải mà không thấy món (mã sai, món bị ẩn) → không cho hỏi.
  const khongCoMon = thucDon && !mon

  return (
    <div className="trang co-thanh-duoi">
      <ThanhTieuDe tieuDe={t('m05.tieuDe')} quayLaiVe={`/ban/${maBan}`} />

      <div className="noi-dung hoi-thoai">
        {mon && (
          <div className="mon-dang-hoi">
            <div className="anh-mon" aria-hidden="true">{mon.ten.charAt(0)}</div>
            <div>
              <h2>{mon.ten}</h2>
              <p>{dinhDangTien(mon.gia)}{t('chung.dong')}</p>
            </div>
          </div>
        )}
        {khongCoMon && <p className="thong-bao loi">{t('m05.khongCoMon')}</p>}
        {!thucDon && <p className="dang-tai">{t('chung.dangTai')}</p>}

        {mon && <p className="bong-chat ai">{t('m05.chao', { ten: mon.ten })}</p>}
        {lichSu.map((tin, i) => (
          <p key={i} className={`bong-chat ${tin.ai} ${tin.loai || ''}`}>
            {tin.noiDung}
            {tin.loai === 'du-phong' && <span className="ghi-chu-nho"> {t('m05.duPhong')}</span>}
            {tin.loai === 'het-luot' && <span className="ghi-chu-nho"> {t('m05.hetLuot')}</span>}
          </p>
        ))}
        {dangHoi && <p className="bong-chat ai dang-tai">{t('m05.dangTraLoi')}</p>}
        <div ref={cuoiRef} />

        {mon && (
          <div className="hang-chon">
            {Array.isArray(goiYNhanh) &&
              goiYNhanh.map((c) => (
                <button key={c} className="chip" disabled={dangHoi} onClick={() => gui(c)}>
                  {c}
                </button>
              ))}
          </div>
        )}
        <p className="ghi-chu-nho">{t('chung.luuYDiUng')}</p>
        {luot !== null && <p className="ghi-chu-nho">{t('chung.luotConLai', { so: luot })}</p>}
        <Link className="nut-lien-ket" to={`/ban/${maBan}`}>← {t('m05.veThucDon')}</Link>
      </div>

      <form
        className="thanh-duoi thanh-duoi-gui o-hoi"
        onSubmit={(e) => {
          e.preventDefault()
          gui(cauHoi)
        }}
      >
        <div className="o-nhap-co-dem">
          <input
            value={cauHoi}
            maxLength={CAU_HOI_TOI_DA}
            onChange={(e) => setCauHoi(e.target.value)}
            placeholder={t('m05.oNhap')}
            aria-label={t('m05.oNhap')}
            disabled={!mon}
          />
          <span className="dem-ky-tu">{cauHoi.length}/{CAU_HOI_TOI_DA}</span>
        </div>
        {/* Hết lượt vẫn cho gửi: server trả thông tin có sẵn của món, không gọi AI */}
        <button className="nut nut-chinh" disabled={dangHoi || !cauHoi.trim() || !mon}>{t('m05.gui')}</button>
      </form>
    </div>
  )
}
