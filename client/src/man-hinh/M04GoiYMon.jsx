// M04 – GỢI Ý MÓN BẰNG AI (U006; B-09, luật F1–F9)
//
// Khách chọn khẩu vị (nhiều), chế độ ăn, ngân sách, ghi chú → bấm Gợi ý → server trả danh sách
// { maMon, lyDo }. Giao diện tra món trong thực đơn đang tải để hiện tên, giá, nút Thêm vào giỏ.
//
// Server đã lọc lại kết quả AI (món có thật, còn bán, đúng chế độ ăn, đúng ngân sách) nên ở đây
// chỉ cần hiển thị. Nếu một mã món lạ vẫn lọt tới (vd thực đơn vừa đổi) thì bỏ qua món đó.
//
// duPhong = true nghĩa là AI lỗi/chậm và server dùng gợi ý theo thẻ vị: lyDo rỗng, giao diện tự
// ghép câu "Hợp khẩu vị: Ngọt, Chua" từ theViTrung.
//
// Luật theo PA2:
//   - Ngân sách là GIÁ TỐI ĐA MỖI MÓN (F1), không phải tổng.
//   - Phải chọn ít nhất một tiêu chí (U006 2a): chưa chọn thì nút Gợi ý bị khoá.
//   - Hết lượt AI vẫn có gợi ý cơ bản (U006 1a): server trả 429 KÈM danh sách gợi ý trong thân lỗi.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useThucDon } from '../api/useThucDon.js'
import { useGioHang } from '../gio-hang/GioHangContext.jsx'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien } from '../tienIch.js'

const THE_VI = ['Cay', 'Ngot', 'Chua', 'Man']
const GHI_CHU_TOI_DA = 200

export default function M04GoiYMon() {
  const { maBan } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const gioHang = useGioHang()
  const { timMon } = useThucDon()

  const [theVi, setTheVi] = useState([])
  const [cheDoAn, setCheDoAn] = useState('')
  const [nganSach, setNganSach] = useState('')
  const [ghiChu, setGhiChu] = useState('')
  const [dangGoi, setDangGoi] = useState(false)
  const [ketQua, setKetQua] = useState(null) // { goiY, duPhong }
  const [loi, setLoi] = useState(null)
  const [luot, setLuot] = useState(null)
  const [daThem, setDaThem] = useState([]) // các maMon vừa bấm Thêm (để đổi chữ nút)

  useEffect(() => {
    api.layLuotAi().then((d) => setLuot(d.soLuotConLai)).catch(() => {})
  }, [])

  // U006 2a: chưa chọn tiêu chí nào thì không gửi (server cũng chặn bằng 400 CHUA_CHON_TIEU_CHI).
  const coTieuChi = theVi.length > 0 || cheDoAn !== '' || Number(nganSach) > 0 || ghiChu.trim() !== ''

  const doiTheVi = (v) => setTheVi((cu) => (cu.includes(v) ? cu.filter((x) => x !== v) : [...cu, v]))

  async function goiY(e) {
    e.preventDefault()
    if (dangGoi || !coTieuChi) return
    setDangGoi(true)
    setLoi(null)
    try {
      const kq = await api.goiYMon({
        theVi,
        cheDoAn: cheDoAn || null,
        nganSach: nganSach ? Number(nganSach) : null,
        ghiChu: ghiChu.trim(),
        ngonNgu: i18n.language,
      })
      setKetQua(kq)
      setLuot(kq.soLuotConLai)
    } catch (e2) {
      if (e2.loi === 'HET_LUOT_AI') {
        setLuot(0)
        // Server gửi kèm gợi ý cơ bản trong thân lỗi 429 → vẫn hiện cho khách.
        if (e2.duLieu?.goiY) {
          setKetQua({ goiY: e2.duLieu.goiY, duPhong: true, hetLuot: true })
          setLoi(null)
        } else setLoi(t('chung.hetLuotAi'))
      } else if (e2.loi === 'CHUA_CHON_TIEU_CHI') setLoi(t('m04.canTieuChi'))
      else if (e2.loi === 'GUI_QUA_NHANH') setLoi(t('chung.guiQuaNhanh'))
      else if (e2.loi === 'MAT_KET_NOI') setLoi(t('chung.matKetNoi'))
      else setLoi(t('chung.loiKhac'))
    } finally {
      setDangGoi(false)
    }
  }

  function them(mon) {
    gioHang.them(mon)
    setDaThem((cu) => [...cu, mon.maMon])
  }

  // Lý do hiển thị: lý do của AI, hoặc câu tự ghép khi là gợi ý dự phòng.
  const lyDo = (g) =>
    g.lyDo || (g.theViTrung?.length ? t('m04.lyDoDuPhong', { vi: g.theViTrung.map((v) => t(`theVi.${v}`)).join(', ') }) : '')

  const dsGoiY = (ketQua?.goiY || []).map((g) => ({ g, mon: timMon(g.maMon) })).filter((x) => x.mon && x.mon.tinhTrang === 'Con')

  return (
    <div className="trang co-thanh-duoi">
      <ThanhTieuDe tieuDe={t('m04.tieuDe')} quayLaiVe={`/ban/${maBan}`} />

      <form className="noi-dung bieu-mau" onSubmit={goiY}>
        <fieldset>
          <legend>{t('m04.khauVi')}</legend>
          <div className="hang-chon">
            {THE_VI.map((v) => (
              <label key={v} className={theVi.includes(v) ? 'chip dang-chon' : 'chip'}>
                <input type="checkbox" checked={theVi.includes(v)} onChange={() => doiTheVi(v)} />
                {t(`theVi.${v}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <label>
          {t('m04.cheDoAn')}
          {/* Giá trị gửi server là chữ trong CSDL ('Ăn chay'), không phụ thuộc ngôn ngữ giao diện */}
          <select value={cheDoAn} onChange={(e) => setCheDoAn(e.target.value)}>
            <option value="">{t('m04.khongYeuCau')}</option>
            <option value="Ăn chay">{t('m04.anChay')}</option>
          </select>
        </label>

        <label>
          {t('m04.nganSach')}
          <input
            type="number"
            inputMode="numeric"
            min="1000"
            step="1000"
            value={nganSach}
            onChange={(e) => setNganSach(e.target.value)}
            placeholder="60000"
          />
        </label>

        <label>
          {t('m04.ghiChu')}
          <textarea value={ghiChu} maxLength={GHI_CHU_TOI_DA} rows={2} onChange={(e) => setGhiChu(e.target.value)} />
          <span className="dem-ky-tu">{ghiChu.length}/{GHI_CHU_TOI_DA}</span>
        </label>

        {!coTieuChi && <p className="ghi-chu-nho">{t('m04.canTieuChi')}</p>}
        {/* Hết lượt vẫn cho bấm: server trả gợi ý cơ bản, không gọi AI (U006 1a) */}
        <button className="nut nut-chinh nut-rong" disabled={dangGoi || !coTieuChi}>
          {dangGoi ? t('m04.dangGoiY') : `✨ ${t('m04.goiY')}`}
        </button>
        {luot !== null && <p className="ghi-chu-nho">{t('chung.luotConLai', { so: luot })}</p>}
        <p className="ghi-chu-nho">{t('chung.luuYDiUng')}</p>
      </form>

      {loi && <p className="thong-bao loi khung-le">{loi}</p>}

      {ketQua && (
        <section className="noi-dung">
          <h2 className="tieu-de-nho">{t('m04.ketQua')}</h2>
          {ketQua.duPhong && <p className="thong-bao">{ketQua.hetLuot ? t('m04.hetLuotDuPhong') : t('m04.duPhong')}</p>}
          {dsGoiY.length === 0 && <p>{t('m04.khongCoMon')}</p>}
          <ul className="ds-mon">
            {dsGoiY.map(({ g, mon }) => (
              <li key={mon.maMon} className="the-mon">
                <div className="anh-mon" aria-hidden="true">{mon.ten.charAt(0)}</div>
                <div className="thong-tin-mon">
                  <h3>{mon.ten}</h3>
                  {lyDo(g) && <p className="mo-ta">💡 {lyDo(g)}</p>}
                  <div className="hang-gia">
                    <strong>{dinhDangTien(mon.gia)}{t('chung.dong')}</strong>
                    <button className="nut nut-chinh nut-nho" onClick={() => them(mon)}>
                      {daThem.includes(mon.maMon) ? t('m04.daThem') : `+ ${t('m04.themVaoGio')}`}
                    </button>
                  </div>
                  <Link className="nut-lien-ket" to={`/ban/${maBan}/hoi-dap/${mon.maMon}`}>
                    💬 {t('m04.hoiVeMon')}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {gioHang.tongSoLuong > 0 && (
        <button className="thanh-duoi" onClick={() => navigate(`/ban/${maBan}/gio-hang`)}>
          <span>{t('m01.gioHang', { so: gioHang.tongSoLuong })}</span>
          <strong>{dinhDangTien(gioHang.tamTinh)}{t('chung.dong')} →</strong>
        </button>
      )}
    </div>
  )
}
