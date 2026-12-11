// B-07: NHẬN CẬP NHẬT TRỰC TIẾP (REALTIME) CHO MỘT BÀN.
//
// Bình thường trình duyệt phải hỏi server mới biết có gì mới. Với Socket.IO, server giữ
// một đường kết nối mở và CHỦ ĐỘNG đẩy tin khi bếp đổi trạng thái món, thu ngân xác nhận...
//
// Cách dùng trong màn hình:
//   const ketNoi = useRealtimePhien(maBan, {
//     'mon:doi_trang_thai': (d) => ...,
//     'hoa_don:cap_nhat':   (d) => ...,
//     ketNoiLai: () => taiLai(),   // mạng chập chờn rồi nối lại → tải lại cho chắc
//   })
//   ketNoi === 'da-ket-noi' | 'dang-ket-noi' | 'mat-ket-noi'
//
// Hợp đồng với server (Người A viết phía server, xem docs/API-phia-khach.md mục Socket):
//   - Client kết nối tới cùng địa chỉ trang (Vite chuyển /socket.io sang cổng 3000), gửi kèm cookie.
//   - Mỗi lần kết nối (kể cả nối lại) client gửi "phien:tham_gia" { ma_ban }.
//     Server kiểm tra device_token có trong phiên của bàn → cho vào phòng "phien:{ma_phien}" (PA3 6.4).
//   - Dữ liệu sự kiện đi qua doiVao (snake_case, enum có dấu → camelCase, mã không dấu).
//   - LÝ DO tải lại khi nối lại: trong lúc mất mạng có thể đã lỡ vài sự kiện.
import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { DANG_DUNG_MOCK } from '../api'
import { kenhGia, phat, docTrangThai, trangThaiMon } from '../api/mock.js'
import { doiRa, doiVao } from '../api/doiDuLieu.js'

export const SU_KIEN = ['don:moi', 'mon:doi_trang_thai', 'mon:het', 'ban:doi_trang_thai', 'hoa_don:cap_nhat', 'phien:thu_hoi']

/** Kết nối Socket.IO thật. Trả về hàm ngắt kết nối. */
function ketNoiThat(maBan, goi) {
  const socket = io({ withCredentials: true })
  let lanDau = true
  socket.on('connect', () => {
    socket.emit('phien:tham_gia', doiRa({ maBan: Number(maBan) }))
    goi('trangThai', 'da-ket-noi')
    if (!lanDau) goi('ketNoiLai')
    lanDau = false
  })
  socket.on('disconnect', () => goi('trangThai', 'mat-ket-noi'))
  socket.on('connect_error', () => goi('trangThai', 'mat-ket-noi'))
  for (const ten of SU_KIEN) socket.on(ten, (duLieu) => goi(ten, doiVao(duLieu)))
  return () => socket.disconnect()
}

/** Kết nối GIẢ cho chế độ mock: nghe kenhGia + giả "bếp" đổi trạng thái món theo thời gian. */
function ketNoiGia(maBan, goi) {
  const nghe = (e) => {
    // Sự kiện không ghi maBan (vd mon:het) là sự kiện chung cho mọi bàn.
    if (e.detail?.maBan === undefined || String(e.detail.maBan) === String(maBan)) goi(e.type, e.detail)
  }
  for (const ten of SU_KIEN) kenhGia.addEventListener(ten, nghe)

  const anhChup = () => {
    const kq = {}
    for (const d of docTrangThai().don[maBan] || []) for (const m of d.mon) kq[m.maMtd] = trangThaiMon(m, d.thoiGianGui)
    return kq
  }
  let cu = anhChup()
  const henGio = setInterval(() => {
    const moi = anhChup()
    for (const [ma, trangThai] of Object.entries(moi)) {
      if (cu[ma] && cu[ma] !== trangThai) phat('mon:doi_trang_thai', { maBan, maMtd: Number(ma), trangThai })
    }
    cu = moi
  }, 1000)
  const henKetNoi = setTimeout(() => goi('trangThai', 'da-ket-noi'), 200)

  return () => {
    for (const ten of SU_KIEN) kenhGia.removeEventListener(ten, nghe)
    clearInterval(henGio)
    clearTimeout(henKetNoi)
  }
}

export function useRealtimePhien(maBan, xuLy, { batDau = true } = {}) {
  const [ketNoi, setKetNoi] = useState('dang-ket-noi')
  // Giữ hàm xử lý mới nhất trong ref: màn hình vẽ lại không làm ngắt/nối lại socket.
  const xuLyRef = useRef(xuLy)
  xuLyRef.current = xuLy

  useEffect(() => {
    if (!batDau) return undefined
    const goi = (ten, duLieu) => {
      if (ten === 'trangThai') setKetNoi(duLieu)
      else xuLyRef.current[ten]?.(duLieu)
    }
    return DANG_DUNG_MOCK ? ketNoiGia(maBan, goi) : ketNoiThat(maBan, goi)
  }, [maBan, batDau])

  return ketNoi
}
