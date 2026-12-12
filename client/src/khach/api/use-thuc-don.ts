import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { ApiError, api } from '.';
import type { NgonNgu } from '../i18n';
import type { MonKhach, ThucDon } from './kieu';

/**
 * HOOK DÙNG CHUNG: lấy thực đơn theo ngôn ngữ đang chọn (M01, M03, M04, M05).
 * Bộ nhớ đệm theo (ngôn ngữ, bàn): chuyển qua lại giữa các màn hình không phải tải lại.
 * Gửi kèm mã bàn để server kiểm tra QR (bàn không có / Ngừng sử dụng → 404 BAN_KHONG_HOP_LE).
 */
const boNhoDem = new Map<string, Promise<ThucDon>>();

function taiThucDon(ngonNgu: NgonNgu, ban: string, boQuaDem: boolean) {
  const khoa = `${ngonNgu}|${ban}`;
  let hua = boNhoDem.get(khoa);
  if (boQuaDem || !hua) {
    hua = api.layThucDon(ngonNgu, ban);
    hua.catch(() => boNhoDem.delete(khoa)); // lỗi thì lần sau tải lại
    boNhoDem.set(khoa, hua);
  }
  return hua;
}

/** Xoá bộ nhớ đệm (vd khi nhận sự kiện mon:het) để lần sau lấy dữ liệu mới. */
export const xoaDemThucDon = () => boNhoDem.clear();

export function useThucDon() {
  const { i18n } = useTranslation();
  const ngonNgu: NgonNgu = i18n.language === 'en' ? 'en' : 'vi';
  const { maQr = '' } = useParams();
  const [thucDon, setThucDon] = useState<ThucDon | null>(null);
  const [loi, setLoi] = useState<string | null>(null); // mã lỗi, vd 'BAN_KHONG_HOP_LE', 'MAT_KET_NOI'
  const [lanTai, setLanTai] = useState(0);

  useEffect(() => {
    let daHuy = false; // tránh ghi dữ liệu cũ nếu khách đổi ngôn ngữ liên tục
    setLoi(null);
    taiThucDon(ngonNgu, maQr, lanTai > 0)
      .then((d) => !daHuy && setThucDon(d))
      .catch((e: unknown) => !daHuy && setLoi(e instanceof ApiError ? e.code : 'LOI_KHONG_XAC_DINH'));
    return () => {
      daHuy = true;
    };
  }, [ngonNgu, maQr, lanTai]);

  const taiLai = useCallback(() => setLanTai((x) => x + 1), []);
  const timMon = useCallback(
    (maMon: number | string): MonKhach | null => thucDon?.mon.find((m) => m.maMon === Number(maMon)) ?? null,
    [thucDon],
  );
  return { thucDon, loi, taiLai, timMon };
}
