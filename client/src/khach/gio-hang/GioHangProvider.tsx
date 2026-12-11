import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { docLuu } from '../tien-ich';
import { GHI_CHU_TOI_DA, GioHangContext, SO_MON_TOI_DA, type GioHang, type MonTrongGio } from './gio-hang-context';

/**
 * Cấp giỏ hàng cho mọi màn hình của MỘT bàn (dùng React Context: các màn hình lấy ra bằng
 * useGioHang() mà không phải truyền props qua nhiều tầng). Lưu localStorage theo bàn,
 * tải lại trang không mất giỏ.
 */
export function GioHangProvider({ ban, children }: { ban: string; children: ReactNode }) {
  const khoaLuu = `gio_hang_ban_${ban}`;
  const [dsMon, setDsMon] = useState<MonTrongGio[]>(() => docLuu(localStorage, khoaLuu, []));

  useEffect(() => {
    localStorage.setItem(khoaLuu, JSON.stringify(dsMon));
  }, [khoaLuu, dsMon]);

  // useMemo: chỉ tạo lại object khi dsMon đổi, tránh vẽ lại thừa.
  const giaTri = useMemo<GioHang>(
    () => ({
      dsMon,
      tongSoLuong: dsMon.reduce((s, m) => s + m.soLuong, 0),
      tamTinh: dsMon.reduce((s, m) => s + m.gia * m.soLuong, 0),
      them(mon) {
        setDsMon((cu) => {
          if (cu.some((m) => m.maMon === mon.maMon)) {
            return cu.map((m) => (m.maMon === mon.maMon ? { ...m, soLuong: m.soLuong + 1 } : m));
          }
          if (cu.length >= SO_MON_TOI_DA) return cu; // đủ 20 món khác nhau thì không thêm nữa
          return [...cu, { maMon: mon.maMon, ten: mon.ten, gia: mon.gia, soLuong: 1, ghiChu: '' }];
        });
      },
      doiSoLuong(maMon, chenhLech) {
        setDsMon((cu) =>
          cu
            .map((m) => (m.maMon === maMon ? { ...m, soLuong: m.soLuong + chenhLech } : m))
            .filter((m) => m.soLuong > 0), // giảm về 0 thì bỏ khỏi giỏ
        );
      },
      doiGhiChu(maMon, ghiChu) {
        setDsMon((cu) => cu.map((m) => (m.maMon === maMon ? { ...m, ghiChu: ghiChu.slice(0, GHI_CHU_TOI_DA) } : m)));
      },
      xoa(maMon) {
        setDsMon((cu) => cu.filter((m) => m.maMon !== maMon));
      },
      capNhatGia(giaMoi) {
        setDsMon((cu) => cu.map((m) => ({ ...m, gia: giaMoi.find((g) => g.maMon === m.maMon)?.gia ?? m.gia })));
      },
      danhDauKhongCon(dsMaMon) {
        setDsMon((cu) => cu.map((m) => ({ ...m, khongCon: dsMaMon.includes(m.maMon) })));
      },
      lamTrong() {
        setDsMon([]);
      },
    }),
    [dsMon],
  );

  return <GioHangContext.Provider value={giaTri}>{children}</GioHangContext.Provider>;
}
