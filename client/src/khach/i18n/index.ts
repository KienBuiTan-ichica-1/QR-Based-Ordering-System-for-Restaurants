import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en } from './en';
import { vi } from './vi';

/**
 * Cấu hình đa ngôn ngữ cho giao diện khách (B-06).
 * Thêm ngôn ngữ mới: tạo tệp như en.ts và thêm vào `resources`, không phải sửa màn hình nào.
 * Ngôn ngữ chọn được lưu ở localStorage (trình duyệt) và ở server (THIET_BI.ngon_ngu).
 */
const KHOA_LUU = 'ngon_ngu';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: { vi: { translation: vi }, en: { translation: en } },
    lng: localStorage.getItem(KHOA_LUU) || 'vi',
    fallbackLng: 'vi', // thiếu chuỗi tiếng Anh thì dùng tiếng Việt
    interpolation: { escapeValue: false }, // React đã tự chống XSS khi hiển thị chữ
  });
  i18n.on('languageChanged', (lng) => localStorage.setItem(KHOA_LUU, lng));
}

export type NgonNgu = 'vi' | 'en';
export const ngonNguHienTai = (): NgonNgu => (i18n.language === 'en' ? 'en' : 'vi');
export default i18n;
