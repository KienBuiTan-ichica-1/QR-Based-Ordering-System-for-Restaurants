import { describe, expect, it } from 'vitest';
import { doiRa, doiVao } from './doi-du-lieu';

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
    });
  });

  it('thẻ vị, tình trạng món; chữ có dấu kiểu tổ hợp (NFD) vẫn nhận; "Huỷ" và "Hủy" đều thành Huy', () => {
    expect(doiVao({ the_vi: ['Ngọt'.normalize('NFD'), 'Cay'], tinh_trang: 'Hết' })).toEqual({
      theVi: ['Ngot', 'Cay'],
      tinhTrang: 'Het',
    });
    expect(doiVao({ trang_thai: 'Huỷ' })).toEqual({ trangThai: 'Huy' });
    expect(doiVao({ trang_thai: 'Hủy' })).toEqual({ trangThai: 'Huy' });
  });

  it('không đổi giá trị của trường không phải enum; thẻ vị lạ giữ nguyên', () => {
    expect(doiVao({ ten: 'Xong', ghi_chu: 'Chờ', the_vi: ['Đắng'] })).toEqual({ ten: 'Xong', ghiChu: 'Chờ', theVi: ['Đắng'] });
  });

  it('details của lỗi 429 HET_LUOT_AI', () => {
    expect(doiVao({ so_luot_con_lai: 0, goi_y: [{ ma_mon: 1, ly_do: '', the_vi_trung: ['Ngọt'] }] })).toEqual({
      soLuotConLai: 0,
      goiY: [{ maMon: 1, lyDo: '', theViTrung: ['Ngot'] }],
    });
  });
});

describe('doiRa: giao diện → JSON gửi server', () => {
  it('đổi tên trường và enum ngược lại (viết như CSDL)', () => {
    expect(
      doiRa({ maYeuCau: 'x', mon: [{ maMon: 1, giaKhachThay: 5 }], hinhThuc: 'ChuyenKhoan', khauVi: ['Ngot'] }),
    ).toEqual({
      ma_yeu_cau: 'x',
      mon: [{ ma_mon: 1, gia_khach_thay: 5 }],
      hinh_thuc: 'Chuyển khoản',
      khau_vi: ['Ngọt'],
    });
  });
});
