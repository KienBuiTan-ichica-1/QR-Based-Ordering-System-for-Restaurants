// GIỎ HÀNG dùng chung cho M01 (thêm món) và M03 (sửa, gửi đơn).
//
// Dùng React Context: một "kho" dữ liệu đặt ở trên cùng, các màn hình bên dưới
// lấy ra bằng useGioHang() mà không phải truyền props qua nhiều tầng.
//
// Giỏ hàng chỉ nằm ở TRÌNH DUYỆT (localStorage), chưa gửi lên server.
// Chỉ khi bấm "Gửi đơn" ở M03 thì mới thành đơn trong CSDL.
// Mỗi bàn một giỏ riêng (khoá theo maBan).
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export const GHI_CHU_TOI_DA = 200 // luật B: ghi chú tối đa 200 ký tự
export const SO_MON_TOI_DA = 20 // tối đa 20 món mỗi đơn

const GioHangContext = createContext(null)

export function GioHangProvider({ maBan, children }) {
  const khoaLuu = `gio_hang_ban_${maBan}`

  // Mỗi phần tử: { maMon, ten, gia, soLuong, ghiChu, khongCon? }
  // Lưu kèm tên và giá lúc thêm để hiển thị ở M03 và gửi giaKhachThay.
  const [dsMon, setDsMon] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(khoaLuu)) || []
    } catch {
      return []
    }
  })

  // Mỗi lần giỏ đổi thì lưu lại, để tải lại trang không mất giỏ.
  useEffect(() => {
    localStorage.setItem(khoaLuu, JSON.stringify(dsMon))
  }, [khoaLuu, dsMon])

  // useMemo: chỉ tạo lại object khi dsMon đổi, tránh vẽ lại thừa.
  const giaTri = useMemo(() => {
    const capNhat = (maMon, thayDoi) =>
      setDsMon((cu) => cu.map((m) => (m.maMon === maMon ? { ...m, ...thayDoi(m) } : m)))

    return {
      dsMon,
      tongSoLuong: dsMon.reduce((s, m) => s + m.soLuong, 0),
      tamTinh: dsMon.reduce((s, m) => s + m.gia * m.soLuong, 0),

      them(mon) {
        setDsMon((cu) => {
          const daCo = cu.find((m) => m.maMon === mon.maMon)
          if (daCo) return cu.map((m) => (m.maMon === mon.maMon ? { ...m, soLuong: m.soLuong + 1 } : m))
          if (cu.length >= SO_MON_TOI_DA) return cu // đủ 20 món khác nhau thì không thêm nữa
          return [...cu, { maMon: mon.maMon, ten: mon.ten, gia: mon.gia, soLuong: 1, ghiChu: '' }]
        })
      },
      doiSoLuong(maMon, chenhLech) {
        setDsMon((cu) =>
          cu
            .map((m) => (m.maMon === maMon ? { ...m, soLuong: m.soLuong + chenhLech } : m))
            .filter((m) => m.soLuong > 0), // giảm về 0 thì bỏ khỏi giỏ
        )
      },
      doiGhiChu(maMon, ghiChu) {
        capNhat(maMon, () => ({ ghiChu: ghiChu.slice(0, GHI_CHU_TOI_DA) }))
      },
      xoa(maMon) {
        setDsMon((cu) => cu.filter((m) => m.maMon !== maMon))
      },
      // Gọi khi server báo 409 GIA_DOI: cập nhật giá mới để khách xem lại.
      capNhatGia(giaMoi) {
        setDsMon((cu) =>
          cu.map((m) => {
            const moi = giaMoi.find((g) => g.maMon === m.maMon)
            return moi ? { ...m, gia: moi.gia } : m
          }),
        )
      },
      // Gọi khi server báo 422 MON_KHONG_CON: đánh dấu đỏ các món đã hết.
      danhDauKhongCon(dsMaMon) {
        setDsMon((cu) => cu.map((m) => ({ ...m, khongCon: dsMaMon.includes(m.maMon) })))
      },
      lamTrong() {
        setDsMon([])
      },
    }
  }, [dsMon])

  return <GioHangContext.Provider value={giaTri}>{children}</GioHangContext.Provider>
}

export function useGioHang() {
  const ctx = useContext(GioHangContext)
  if (!ctx) throw new Error('useGioHang phải dùng bên trong <GioHangProvider>')
  return ctx
}
