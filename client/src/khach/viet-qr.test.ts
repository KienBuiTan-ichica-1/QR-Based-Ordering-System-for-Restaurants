import { describe, expect, it } from 'vitest';
import { boDau, crc16, taoNoiDungVietQR, tenHienThiNganHang, timMaBin } from './viet-qr';

/** Tách chuỗi TLV thành { id: giaTri } để kiểm tra từng trường. */
function tach(chuoi: string) {
  const kq: Record<string, string> = {};
  let i = 0;
  while (i < chuoi.length) {
    const id = chuoi.slice(i, i + 2);
    const dai = Number(chuoi.slice(i + 2, i + 4));
    kq[id] = chuoi.slice(i + 4, i + 4 + dai);
    i += 4 + dai;
  }
  return kq;
}

describe('VietQR', () => {
  it('CRC16-CCITT đúng giá trị kiểm tra chuẩn ("123456789" → 29B1)', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('bỏ dấu và ký tự lạ trong nội dung chuyển khoản', () => {
    expect(boDau('Hoá đơn #5001 – Bàn 03')).toBe('Hoa don 5001  Ban 03');
  });

  it('đủ các trường: ngân hàng, số tài khoản, số tiền, nội dung, CRC hợp lệ', () => {
    const qr = taoNoiDungVietQR({ maNganHang: '970436', soTaiKhoan: '0123456789', soTien: 150000, noiDung: 'HD5001' });
    const t = tach(qr);
    expect(t['00']).toBe('01');
    expect(t['01']).toBe('12');
    expect(t['53']).toBe('704');
    expect(t['54']).toBe('150000');
    expect(t['58']).toBe('VN');
    expect(tach(t['62'])['08']).toBe('HD5001');
    const tk = tach(t['38']);
    expect(tk['00']).toBe('A000000727');
    expect(tk['02']).toBe('QRIBFTTA');
    expect(tach(tk['01'])).toEqual({ '00': '970436', '01': '0123456789' });
    expect(qr.slice(-4)).toBe(crc16(qr.slice(0, -4)));
  });
});

describe('timMaBin', () => {
  it.each([
    ['970436 - Vietcombank', '970436'],
    ['970422 - MB Bank', '970422'],
    ['Vietcombank', '970436'],
    ['MB Bank', '970422'],
    ['Ngân hàng BIDV', '970418'],
    ['970436', '970436'],
    ['Ngân hàng Lạ', null],
    [null, null],
  ] as [string | null, string | null][])('%s → %s', (ten, bin) => {
    expect(timMaBin(ten)).toBe(bin);
  });

  it('mọi ngân hàng trong danh sách của nhóm (lib/banks.ts) đều ra mã BIN', async () => {
    const { VIETQR_BANKS } = await import('../lib/banks');
    for (const nh of VIETQR_BANKS) expect(timMaBin(nh)).toMatch(/^\d{6}$/);
  });
});

it('tenHienThiNganHang bỏ mã BIN ở đầu', () => {
  expect(tenHienThiNganHang('970436 - Vietcombank')).toBe('Vietcombank');
  expect(tenHienThiNganHang('ACB')).toBe('ACB');
});
