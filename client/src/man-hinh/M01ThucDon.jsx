// M01 – THỰC ĐƠN (U001; luật B1, B2, B8)
//
// Khách quét QR → vào đây, xem món ngay mà CHƯA cần mã bàn.
// - Lọc theo danh mục, đổi VI/EN (tải lại thực đơn theo ngôn ngữ).
// - Món Hết: làm mờ, không bấm Thêm được.
// - Thanh dưới cùng: số món trong giỏ + tạm tính. Bấm vào:
//     đã vào bàn  → M03 Giỏ hàng
//     chưa vào bàn → M02 Nhập mã (đúng sơ đồ PA3: "Gọi món, chưa vào bàn")
// - Nút Gợi ý cho tôi → M04; nút 💬 trên từng món → M05 hỏi về ĐÚNG món đó (PA2 F5).
//   Không cần vào bàn cũng dùng được.
// - QR sai / bàn Ngừng sử dụng → server trả 404 BAN_KHONG_HOP_LE → hiện thông báo, không hiện món.
// - Đã vào bàn: hiện nút "Đơn của bàn" → M06.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useThucDon } from '../api/useThucDon.js'
import { useGioHang } from '../gio-hang/GioHangContext.jsx'
import ThanhTieuDe from '../thanh-phan/ThanhTieuDe.jsx'
import { dinhDangTien } from '../tienIch.js'

export default function M01ThucDon() {
  const { maBan } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const gioHang = useGioHang()

  // Thực đơn theo ngôn ngữ đang chọn (đổi VI/EN là tự tải lại) — xem api/useThucDon.js
  const { thucDon, loi, taiLai } = useThucDon()
  const [danhMucChon, setDanhMucChon] = useState(null) // null = Tất cả
  const [phien, setPhien] = useState(null) // { daVaoBan, tenBan }
  // Hỏi server thiết bị này đã vào bàn chưa (để biết nút dưới cùng đi đâu).
  useEffect(() => {
    api.layTrangThaiPhien(maBan).then(setPhien).catch(() => setPhien(null))
  }, [maBan])

  const dsMonHienThi = thucDon
    ? thucDon.mon.filter((m) => danhMucChon === null || m.maDanhMuc === danhMucChon)
    : []

  function moGioHang() {
    navigate(phien?.daVaoBan ? `/ban/${maBan}/gio-hang` : `/ban/${maBan}/nhap-ma`)
  }

  return (
    <div className="trang co-thanh-duoi">
      <ThanhTieuDe tieuDe={phien?.tenBan || ''} />

      <div className="hang-nut-ai">
        <Link className="nut" to={`/ban/${maBan}/goi-y`}>✨ {t('m01.goiYAI')}</Link>
        {phien?.daVaoBan && <Link className="nut" to={`/ban/${maBan}/don`}>🧾 {t('chung.donCuaBan')}</Link>}
      </div>

      {loi === 'BAN_KHONG_HOP_LE' && <div className="thong-bao loi">{t('m01.banKhongHopLe')}</div>}
      {loi && loi !== 'BAN_KHONG_HOP_LE' && (
        <div className="thong-bao loi">
          {t('m01.loiTaiThucDon')}{' '}
          <button className="nut-lien-ket" onClick={taiLai}>{t('chung.thuLai')}</button>
        </div>
      )}
      {!thucDon && !loi && <p className="dang-tai">{t('chung.dangTai')}</p>}

      {thucDon && (
        <>
          {/* Thanh danh mục cuộn ngang */}
          <nav className="danh-muc">
            <button className={danhMucChon === null ? 'chip dang-chon' : 'chip'} onClick={() => setDanhMucChon(null)}>
              {t('m01.tatCa')}
            </button>
            {thucDon.danhMuc.map((dm) => (
              <button
                key={dm.maDanhMuc}
                className={danhMucChon === dm.maDanhMuc ? 'chip dang-chon' : 'chip'}
                onClick={() => setDanhMucChon(dm.maDanhMuc)}
              >
                {dm.ten}
              </button>
            ))}
          </nav>

          <ul className="ds-mon">
            {dsMonHienThi.map((mon) => (
              <TheMon key={mon.maMon} mon={mon} maBan={maBan} onThem={() => gioHang.them(mon)} />
            ))}
          </ul>
        </>
      )}

      {gioHang.tongSoLuong > 0 && (
        <button className="thanh-duoi" onClick={moGioHang}>
          <span>{t('m01.gioHang', { so: gioHang.tongSoLuong })}</span>
          <strong>{dinhDangTien(gioHang.tamTinh)}{t('chung.dong')} · {t('m01.goiMon')} →</strong>
        </button>
      )}
    </div>
  )
}

// Một thẻ món trong danh sách.
function TheMon({ mon, maBan, onThem }) {
  const { t } = useTranslation()
  const het = mon.tinhTrang === 'Het'
  return (
    <li className={het ? 'the-mon het' : 'the-mon'}>
      {/* Chưa có ảnh thật: hiện ô màu với chữ cái đầu. Khi có ảnh thì dùng <img src={mon.hinhAnh}>. */}
      <div className="anh-mon" aria-hidden="true">{mon.ten.charAt(0)}</div>
      <div className="thong-tin-mon">
        <h3>{mon.ten}</h3>
        {mon.moTa && <p className="mo-ta">{mon.moTa}</p>}
        <div className="the-vi">
          {mon.theVi.map((v) => (
            <span key={v} className={`nhan nhan-${v}`}>{t(`theVi.${v}`)}</span>
          ))}
          {mon.mucCay > 0 && <span className="nhan nhan-Cay">🌶 {t('m01.mucCay', { muc: mon.mucCay })}</span>}
        </div>
        <div className="hang-gia">
          <strong>{dinhDangTien(mon.gia)}{t('chung.dong')}</strong>
          <Link
            className="nut nut-nho nut-hoi-ai"
            to={`/ban/${maBan}/hoi-dap/${mon.maMon}`}
            aria-label={t('m01.hoiAIMon', { ten: mon.ten })}
            title={t('m01.hoiAIMon', { ten: mon.ten })}
          >
            💬
          </Link>
          {het ? (
            <span className="chu-het">{t('m01.daHet')}</span>
          ) : (
            <button className="nut nut-chinh nut-nho" onClick={onThem}>+ {t('m01.them')}</button>
          )}
        </div>
      </div>
    </li>
  )
}
