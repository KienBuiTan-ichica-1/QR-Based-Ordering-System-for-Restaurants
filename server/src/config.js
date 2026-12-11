// Đọc cấu hình từ biến môi trường (tệp .env, xem .env.example).
// KHÔNG viết mật khẩu, API key vào mã nguồn hay đẩy .env lên Git (PhanCong mục 7).
import 'dotenv/config'

const danhSach = (chuoi) =>
  chuoi
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const cauHinh = {
  cong: Number(process.env.PORT || 3000),
  laProduction: process.env.NODE_ENV === 'production',
  // Số proxy đứng trước server (Nginx, Render...). 0 = chạy trực tiếp. Sai số này thì req.ip sai.
  trustProxy: Number(process.env.TRUST_PROXY || 0),

  // Bỏ trống DATABASE_URL → server dùng dữ liệu mẫu trong bộ nhớ (để B chạy được khi chưa có CSDL của A).
  databaseUrl: process.env.DATABASE_URL || '',

  // Các trang được phép gọi API ghi dữ liệu (kiểm tra Origin — B-01).
  nguonChoPhep: danhSach(process.env.CLIENT_ORIGIN || 'http://localhost:5173'),

  ai: {
    // 'gia'    : AI giả, không tốn tiền, dùng khi phát triển và kiểm thử (B-10)
    // 'claude' : gọi Claude thật qua Anthropic SDK — cần ANTHROPIC_API_KEY trong .env của SERVER
    nhaCungCap: process.env.AI_PROVIDER || 'gia',
    model: process.env.AI_MODEL || 'claude-opus-5-5',
    // Chế độ của AI giả: binh-thuong | du-lieu-bay | loi | cham
    cheDoGia: process.env.AI_GIA_CHE_DO || 'binh-thuong',
  },

  // F9: tối đa 20 lượt AI mỗi thiết bị mỗi ngày (lưu ở bảng LUOT_HOI_AI).
  luotAiMoiThietBi: Number(process.env.AI_LUOT_MOI_THIET_BI || 20),
  // F9: thêm bộ đếm theo IP trong bộ nhớ (không lưu CSDL — N10) để chặn người xoá cookie liên tục.
  // CẦN NHÓM CHỐT con số; tạm cho 60 (≈ 3 thiết bị dùng chung một wifi).
  luotAiMoiIp: Number(process.env.AI_LUOT_MOI_IP || 60),
}
