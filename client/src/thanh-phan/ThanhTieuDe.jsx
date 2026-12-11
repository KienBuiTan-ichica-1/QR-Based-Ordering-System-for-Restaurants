// Thanh tiêu đề trên cùng của các màn hình khách: nút quay lại, tiêu đề, nút đổi VI/EN.
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { api } from '../api'

export default function ThanhTieuDe({ tieuDe, quayLaiVe }) {
  const { t, i18n } = useTranslation()
  const ngonNguKhac = i18n.language === 'vi' ? 'en' : 'vi'

  async function doiNgonNgu() {
    await i18n.changeLanguage(ngonNguKhac) // đổi chữ giao diện ngay
    // Báo server để lần sau server trả thực đơn đúng ngôn ngữ (B8).
    // Lỗi ở đây không quan trọng nên bỏ qua.
    api.doiNgonNgu(ngonNguKhac).catch(() => {})
  }

  return (
    <header className="thanh-tieu-de">
      {quayLaiVe ? (
        <Link className="nut-icon" to={quayLaiVe} aria-label={t('chung.quayLai')}>←</Link>
      ) : (
        <span className="nut-icon-trong" />
      )}
      <h1>{tieuDe}</h1>
      <button className="nut-ngon-ngu" onClick={doiNgonNgu}>
        {ngonNguKhac.toUpperCase()}
      </button>
    </header>
  )
}
