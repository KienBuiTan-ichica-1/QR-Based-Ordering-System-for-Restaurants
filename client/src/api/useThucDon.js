// HOOK DÙNG CHUNG: lấy thực đơn theo ngôn ngữ đang chọn.
//
// Dùng ở M01 (danh sách món), M03 (tên món trong giỏ theo ngôn ngữ), M04 (thẻ món gợi ý).
// Có bộ nhớ đệm theo (ngôn ngữ, bàn): chuyển qua lại giữa các màn hình không phải tải lại.
// Gửi kèm mã bàn để server kiểm tra QR (PA3: bàn không có / Ngừng sử dụng → 404 BAN_KHONG_HOP_LE).
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { api } from './index.js'

const boNhoDem = new Map() // 'vi|3' → Promise<thucDon>

function taiThucDon(ngonNgu, maBan, boQuaDem = false) {
  const khoa = `${ngonNgu}|${maBan}`
  if (boQuaDem || !boNhoDem.has(khoa)) {
    const hua = api.layThucDon(ngonNgu, maBan)
    hua.catch(() => boNhoDem.delete(khoa)) // lỗi thì lần sau tải lại
    boNhoDem.set(khoa, hua)
  }
  return boNhoDem.get(khoa)
}

/** Xoá bộ nhớ đệm (vd khi nhận sự kiện mon:het) để lần sau lấy dữ liệu mới. */
export const xoaDemThucDon = () => boNhoDem.clear()

export function useThucDon() {
  const { i18n } = useTranslation()
  const ngonNgu = i18n.language
  const { maBan } = useParams()
  const [thucDon, setThucDon] = useState(null)
  const [loi, setLoi] = useState(null) // null | mã lỗi, vd 'BAN_KHONG_HOP_LE', 'MAT_KET_NOI'
  const [lanTai, setLanTai] = useState(0)

  useEffect(() => {
    let daHuy = false // tránh ghi dữ liệu cũ nếu khách đổi ngôn ngữ liên tục
    setLoi(null)
    taiThucDon(ngonNgu, maBan, lanTai > 0)
      .then((d) => !daHuy && setThucDon(d))
      .catch((e) => !daHuy && setLoi(e.loi || 'LOI_KHONG_XAC_DINH'))
    return () => {
      daHuy = true
    }
  }, [ngonNgu, maBan, lanTai])

  const taiLai = useCallback(() => setLanTai((x) => x + 1), [])
  /** Tra món theo mã (null nếu chưa tải xong / không có) */
  const timMon = useCallback((maMon) => thucDon?.mon.find((m) => m.maMon === Number(maMon)) ?? null, [thucDon])

  return { thucDon, loi, taiLai, timMon }
}
