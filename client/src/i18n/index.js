// Cấu hình đa ngôn ngữ (B-06, luật N8).
// Mọi chữ trên giao diện nằm trong vi.json / en.json, KHÔNG viết cứng trong code.
// Trong component dùng:  const { t } = useTranslation();  t('m01.them')
// Thêm ngôn ngữ mới: tạo tệp JSON mới và thêm vào "resources" bên dưới, không sửa màn hình nào.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import vi from './vi.json'
import en from './en.json'

const KHOA_LUU = 'ngon_ngu'

i18n.use(initReactI18next).init({
  resources: { vi: { translation: vi }, en: { translation: en } },
  lng: localStorage.getItem(KHOA_LUU) || 'vi',
  fallbackLng: 'vi', // thiếu chuỗi tiếng Anh thì dùng tiếng Việt
  interpolation: { escapeValue: false }, // React đã tự chống XSS khi hiển thị chữ
})

// Lưu lựa chọn để lần sau mở lại vẫn đúng ngôn ngữ.
i18n.on('languageChanged', (lng) => localStorage.setItem(KHOA_LUU, lng))

export default i18n
