// Lỗi chung cho mọi lời gọi API.
// Cả bản mock lẫn bản thật đều ném ra LoiApi, nên màn hình chỉ cần viết
// một kiểu xử lý lỗi:  catch (e) { if (e.loi === 'SAI_MA') ... }
export class LoiApi extends Error {
  /**
   * @param {number} status  mã HTTP, ví dụ 401, 409. Dùng 0 khi mất mạng.
   * @param {object} duLieu  phần thân lỗi (đã đổi sang camelCase). Server thật gửi
   *                         { code, message, ... } (PA3 6.1); mock gửi { loi, ... }.
   */
  constructor(status, duLieu = {}) {
    const ma = duLieu.loi || duLieu.code
    super(duLieu.message || ma || `HTTP ${status}`)
    this.status = status
    this.loi = ma || 'LOI_KHONG_XAC_DINH'
    this.duLieu = duLieu // giữ nguyên để đọc các trường riêng như soLanConLai, giaMoi, goiY
  }
}
