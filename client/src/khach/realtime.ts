import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { DANG_DUNG_MOCK } from './api';
import { doiRa, doiVao } from './api/doi-du-lieu';
import { docTrangThai, kenhGia, phat, trangThaiMon } from './api/mock';

/**
 * B-07: NHẬN CẬP NHẬT TRỰC TIẾP (REALTIME) CHO MỘT BÀN.
 *
 * Với Socket.IO, server giữ một đường kết nối mở và CHỦ ĐỘNG đẩy tin khi bếp đổi trạng thái món,
 * thu ngân xác nhận... Trình duyệt không phải hỏi đi hỏi lại.
 *
 *   const ketNoi = useRealtimePhien(maQr, {
 *     'mon:doi_trang_thai': (d) => ...,
 *     ketNoiLai: () => taiLai(),   // mạng chập chờn rồi nối lại → tải lại cho chắc
 *   });
 *   ketNoi === 'da-ket-noi' | 'dang-ket-noi' | 'mat-ket-noi'
 *
 * Hợp đồng với server (Người A làm phía server — xem docs/API-phia-khach.md mục Socket):
 *   - Mỗi lần kết nối (kể cả nối lại) client gửi "phien:tham_gia" { ban }. Server kiểm tra
 *     device_token có trong phiên của bàn → cho vào phòng "phien:{ma_phien}" (PA3 6.4).
 *   - Dữ liệu sự kiện đi qua doiVao. Nối lại thì tải lại vì có thể đã lỡ vài sự kiện.
 */
export const SU_KIEN = ['don:moi', 'mon:doi_trang_thai', 'mon:het', 'ban:doi_trang_thai', 'hoa_don:cap_nhat', 'phien:thu_hoi'] as const;
export type TenSuKien = (typeof SU_KIEN)[number];
export type TrangThaiKetNoi = 'da-ket-noi' | 'dang-ket-noi' | 'mat-ket-noi';
export interface DuLieuSuKien {
  trangThai?: string;
  maHoaDon?: number;
  maMtd?: number;
  lyDoHuy?: string;
}
type XuLy = Partial<Record<TenSuKien, (d: DuLieuSuKien) => void>> & { ketNoiLai?: () => void };
type Goi = (ten: TenSuKien | 'ketNoiLai', d?: DuLieuSuKien) => void;

function ketNoiThat(ban: string, goi: Goi, datTrangThai: (t: TrangThaiKetNoi) => void) {
  const socket = io({ withCredentials: true });
  let lanDau = true;
  socket.on('connect', () => {
    socket.emit('phien:tham_gia', doiRa({ ban }));
    datTrangThai('da-ket-noi');
    if (!lanDau) goi('ketNoiLai');
    lanDau = false;
  });
  socket.on('disconnect', () => datTrangThai('mat-ket-noi'));
  socket.on('connect_error', () => datTrangThai('mat-ket-noi'));
  for (const ten of SU_KIEN) socket.on(ten, (d: unknown) => goi(ten, doiVao<DuLieuSuKien>(d)));
  return () => {
    socket.disconnect();
  };
}

/** Kết nối GIẢ cho chế độ mock: nghe kenhGia + giả "bếp" đổi trạng thái món theo thời gian. */
function ketNoiGia(ban: string, goi: Goi, datTrangThai: (t: TrangThaiKetNoi) => void) {
  const nghe = (e: Event) => {
    const d = (e as CustomEvent<DuLieuSuKien & { ban?: string }>).detail;
    // Sự kiện không ghi bàn (vd mon:het) là sự kiện chung cho mọi bàn.
    if (d?.ban === undefined || d.ban === ban) goi(e.type as TenSuKien, d);
  };
  for (const ten of SU_KIEN) kenhGia.addEventListener(ten, nghe);

  const anhChup = () => {
    const kq: Record<number, string> = {};
    for (const d of docTrangThai().don[ban] || []) for (const m of d.mon) kq[m.maMtd] = trangThaiMon(m, d.thoiGianGui);
    return kq;
  };
  let cu = anhChup();
  const henGio = setInterval(() => {
    const moi = anhChup();
    for (const [ma, trangThai] of Object.entries(moi)) {
      if (cu[Number(ma)] && cu[Number(ma)] !== trangThai) phat('mon:doi_trang_thai', { ban, maMtd: Number(ma), trangThai });
    }
    cu = moi;
  }, 1000);
  const henKetNoi = setTimeout(() => datTrangThai('da-ket-noi'), 200);

  return () => {
    for (const ten of SU_KIEN) kenhGia.removeEventListener(ten, nghe);
    clearInterval(henGio);
    clearTimeout(henKetNoi);
  };
}

export function useRealtimePhien(ban: string, xuLy: XuLy, { batDau = true } = {}): TrangThaiKetNoi {
  const [ketNoi, setKetNoi] = useState<TrangThaiKetNoi>('dang-ket-noi');
  // Giữ hàm xử lý mới nhất trong ref: màn hình vẽ lại không làm ngắt/nối lại socket.
  const xuLyRef = useRef(xuLy);
  useEffect(() => {
    xuLyRef.current = xuLy;
  });

  useEffect(() => {
    if (!batDau) return undefined;
    const goi: Goi = (ten, d) => {
      if (ten === 'ketNoiLai') xuLyRef.current.ketNoiLai?.();
      else xuLyRef.current[ten]?.(d ?? {});
    };
    return DANG_DUNG_MOCK ? ketNoiGia(ban, goi, setKetNoi) : ketNoiThat(ban, goi, setKetNoi);
  }, [ban, batDau]);

  return ketNoi;
}
