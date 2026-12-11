// Cách báo lỗi thống nhất cho mọi API (PA3 6.1): HTTP status + JSON { code, message }.
// "code" là mã cố định để client xử lý (vd SAI_NGUON, HET_LUOT_AI); "message" để đọc khi debug,
// giao diện KHÔNG in thẳng message mà chọn câu theo ngôn ngữ dựa vào code.
// Dữ liệu gửi kèm (nếu có) viết snake_case như các trường khác của API, vd so_luot_con_lai.

export class LoiApp extends Error {
  /**
   * @param {number} status   mã HTTP (400, 403, 429...)
   * @param {string} code     mã lỗi cố định, client dựa vào mã này
   * @param {string} message
   * @param {object} [them]   dữ liệu thêm gửi kèm, vd { so_luot_con_lai: 0 }
   */
  constructor(status, code, message, them = {}) {
    super(message)
    this.status = status
    this.code = code
    this.them = them
  }
}

/** Middleware cuối cùng của Express: biến mọi lỗi thành JSON. */
export function xuLyLoi(log) {
  // Express nhận biết middleware xử lý lỗi nhờ đủ 4 tham số.
  // eslint-disable-next-line no-unused-vars
  return (loi, req, res, next) => {
    if (loi instanceof LoiApp) {
      return res.status(loi.status).json({ code: loi.code, message: loi.message, ...loi.them })
    }
    // JSON gửi lên hỏng cú pháp (express.json báo lỗi này)
    if (loi.type === 'entity.parse.failed') {
      return res.status(400).json({ code: 'DU_LIEU_KHONG_HOP_LE', message: 'JSON không hợp lệ' })
    }
    // Lỗi không lường trước: ghi log (N9) nhưng không lộ chi tiết cho khách.
    log.error({ err: loi, duongDan: req.path }, 'Lỗi không xử lý được')
    res.status(500).json({ code: 'LOI_HE_THONG', message: 'Có lỗi, vui lòng thử lại' })
  }
}

/**
 * Kiểm tra dữ liệu gửi lên bằng zod. Sai → 400 kèm danh sách trường sai.
 * @param {import('zod').ZodType} soDo
 * @param {'body'|'query'} noi
 */
export const kiemTra = (soDo, noi = 'body') => (req, res, next) => {
  const kq = soDo.safeParse(req[noi] ?? {})
  if (!kq.success) {
    const truongSai = kq.error.issues.map((i) => i.path.join('.') || '(gốc)')
    return next(new LoiApp(400, 'DU_LIEU_KHONG_HOP_LE', 'Dữ liệu gửi lên không hợp lệ', { truong_sai: truongSai }))
  }
  req.duLieu = kq.data // dữ liệu đã kiểm tra, controller chỉ đọc từ đây
  next()
}
