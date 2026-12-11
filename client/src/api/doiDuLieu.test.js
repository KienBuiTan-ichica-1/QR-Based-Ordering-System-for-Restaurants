import { describe, it, expect } from 'vitest'
import { doiRa, doiVao } from './doiDuLieu.js'

describe('doiVao: JSON server → giao diện', () => {
  it('đổi tên trường lồng nhau và giá trị enum', () => {
    expect(
      doiVao({
        trang_thai_phien: 'Đã chốt',
        don: [{ ma_don: 1, mon: [{ ma_mtd: 9, don_gia_luc_dat: 55000, trang_thai: 'Đang làm', ly_do_huy: null }] }],
      }),
    ).toEqual({
      trangThaiPhien: 'DaChot',
      don: [{ maDon: 1, mon: [{ maMtd: 9, donGiaLucDat: 55000, trangThai: 'DangLam', lyDoHuy: null }] }],
    })
  })

  it('thẻ vị và tình trạng món; chữ có dấu kiểu tổ hợp (NFD) vẫn nhận', () => {
    expect(doiVao({ the_vi: ['Ngọt'.normalize('NFD'), 'Cay'], tinh_trang: 'Hết' })).toEqual({ theVi: ['Ngot', 'Cay'], tinhTrang: 'Het' })
  })

  it('không đổi giá trị của trường không phải enum', () => {
    expect(doiVao({ ten: 'Xong', ghi_chu: 'Chờ' })).toEqual({ ten: 'Xong', ghiChu: 'Chờ' })
  })
})

describe('doiRa: giao diện → JSON gửi server', () => {
  it('đổi tên trường và enum ngược lại', () => {
    expect(doiRa({ maYeuCau: 'x', mon: [{ maMon: 1, giaKhachThay: 5 }], hinhThuc: 'ChuyenKhoan', khauVi: ['Ngot'] })).toEqual({
      ma_yeu_cau: 'x',
      mon: [{ ma_mon: 1, gia_khach_thay: 5 }],
      hinh_thuc: 'Chuyển khoản',
      khau_vi: ['Ngọt'],
    })
  })
})
