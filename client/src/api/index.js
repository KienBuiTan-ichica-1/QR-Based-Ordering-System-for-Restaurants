// CỬA DUY NHẤT để màn hình gọi API.
// Màn hình luôn viết:  import { api } from '../api'  rồi  api.vaoBan(...)
// và không cần biết đang dùng mock hay backend thật.
//
// Đổi giữa mock và thật bằng biến VITE_DUNG_MOCK trong tệp .env
// (xem .env.example). Mặc định là mock.
import { apiMock } from './mock.js'
import { apiThat } from './that.js'

const dungMock = import.meta.env.VITE_DUNG_MOCK !== 'false'

// Các hàm về phiên/đơn/hoá đơn đều nhận maBan: server kiểm tra cookie device_token
// có thuộc phiên đang mở của bàn đó không (mock thì kiểm tra trong localStorage).
export const api = dungMock ? apiMock : apiThat
export const DANG_DUNG_MOCK = dungMock

export { LoiApi } from './LoiApi.js'
