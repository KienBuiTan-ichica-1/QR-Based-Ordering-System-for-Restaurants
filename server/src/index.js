// ĐIỂM KHỞI ĐỘNG SERVER: `npm run dev` hoặc `npm start` trong thư mục server.
// Chọn kho dữ liệu và nhà cung cấp AI theo .env rồi giao cho taoUngDung.
import pg from 'pg'
import pino from 'pino'
import { cauHinh } from './config.js'
import { taoUngDung } from './app.js'
import { taoKhoThietBiBoNho, taoKhoThietBiPg } from './modules/thiet-bi/thietBi.repository.js'
import { taoKhoMenuBoNho, taoKhoMenuPg } from './modules/menu/menu.repository.js'
import { taoKhoBanBoNho, taoKhoBanPg } from './modules/menu/ban.repository.js'
import { taoGioiHanLuot } from './modules/ai/gioiHanLuot.js'
import { taoKhoLuotAiBoNho, taoKhoLuotAiPg } from './modules/ai/luotAi.repository.js'
import { taoNhaCungCapGia } from './modules/ai/nhaCungCap.gia.js'

const log = pino()

function taoKho() {
  if (!cauHinh.databaseUrl) {
    log.warn('Chưa có DATABASE_URL → dùng dữ liệu mẫu trong bộ nhớ (mất khi tắt server)')
    return { thietBi: taoKhoThietBiBoNho(), menu: taoKhoMenuBoNho(), ban: taoKhoBanBoNho(), luotAi: taoKhoLuotAiBoNho() }
  }
  const pool = new pg.Pool({ connectionString: cauHinh.databaseUrl })
  return { thietBi: taoKhoThietBiPg(pool), menu: taoKhoMenuPg(pool), ban: taoKhoBanPg(pool), luotAi: taoKhoLuotAiPg(pool) }
}

async function taoNhaCungCapAi() {
  if (cauHinh.ai.nhaCungCap === 'claude') {
    // Nạp động: khi dùng AI giả thì không cần cấu hình gì cho Anthropic.
    const { taoNhaCungCapClaude } = await import('./modules/ai/nhaCungCap.claude.js')
    log.info({ model: cauHinh.ai.model }, 'AI: Claude')
    return taoNhaCungCapClaude({ model: cauHinh.ai.model })
  }
  log.info({ cheDo: cauHinh.ai.cheDoGia }, 'AI: giả (không tốn tiền)')
  return taoNhaCungCapGia({ cheDo: cauHinh.ai.cheDoGia })
}

const kho = taoKho()
const gioiHanLuot = taoGioiHanLuot({
  khoLuot: kho.luotAi,
  toiDaThietBi: cauHinh.luotAiMoiThietBi,
  toiDaIp: cauHinh.luotAiMoiIp,
})

// Mỗi giờ xoá lượt AI cũ hơn 24 giờ (PA3 4.2.14) và bộ đếm IP cũ.
// unref(): hẹn giờ này không giữ tiến trình sống khi server đã tắt.
setInterval(() => {
  gioiHanLuot.donDep()
  kho.luotAi.donDep().catch((loi) => log.error({ err: loi }, 'Dọn LUOT_HOI_AI lỗi'))
}, 60 * 60 * 1000).unref()

const app = taoUngDung({ kho, nhaCungCapAi: await taoNhaCungCapAi(), cauHinh, log, gioiHanLuot })
app.listen(cauHinh.cong, () => log.info(`Server chạy ở http://localhost:${cauHinh.cong}`))
