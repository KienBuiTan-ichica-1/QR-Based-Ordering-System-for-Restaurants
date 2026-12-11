// Kiểm thử tự động cho goiY.js. Chạy:  cd server && npm test
// Mỗi "it(...)" là một tình huống; tên tình huống viết như câu mô tả yêu cầu.
// Đây là kiểu "mock dịch vụ AI" mà việc B-10 yêu cầu: hàm goiAI giả
// trả dữ liệu bậy, báo lỗi, hoặc chậm quá 10 giây.
import { describe, expect, it, vi } from 'vitest'
import { chayCoHanGio, coTieuChi, goiYDuPhong, goiYMon, locGoiY } from './goiY.js'

// Thực đơn mẫu (giống bảng MON: tinhTrang Con/Het, hienThi Hien/An)
const MON = [
  { maMon: 1, gia: 55000, theVi: ['Man'], cheDoAn: null, tinhTrang: 'Con', hienThi: 'Hien' },
  { maMon: 2, gia: 65000, theVi: ['Man', 'Cay'], cheDoAn: null, tinhTrang: 'Con', hienThi: 'Hien' },
  { maMon: 3, gia: 40000, theVi: ['Chua'], cheDoAn: null, tinhTrang: 'Het', hienThi: 'Hien' }, // hết
  { maMon: 4, gia: 50000, theVi: ['Ngot'], cheDoAn: 'An chay', tinhTrang: 'Con', hienThi: 'Hien' },
  { maMon: 5, gia: 30000, theVi: ['Cay'], cheDoAn: null, tinhTrang: 'Con', hienThi: 'An' }, // ẩn
  { maMon: 6, gia: 25000, theVi: ['Cay', 'Man'], cheDoAn: null, tinhTrang: 'Con', hienThi: 'Hien' },
  { maMon: 7, gia: 20000, theVi: ['Ngot'], cheDoAn: 'An chay', tinhTrang: 'Con', hienThi: 'Hien' },
  { maMon: 8, gia: 15000, theVi: ['Man'], cheDoAn: null, tinhTrang: 'Con', hienThi: 'Hien' },
]

describe('locGoiY — không tin kết quả AI', () => {
  it('bỏ món AI bịa ra, món Hết, món Ẩn, món trùng', () => {
    const tuAI = [
      { maMon: 999, lyDo: 'món không có thật' },
      { maMon: 3, lyDo: 'đã hết' },
      { maMon: 5, lyDo: 'đang ẩn' },
      { maMon: 1, lyDo: 'ngon' },
      { maMon: 1, lyDo: 'trùng' },
    ]
    expect(locGoiY(tuAI, MON)).toEqual([{ maMon: 1, lyDo: 'ngon' }])
  })

  it('AI trả sai định dạng (không phải mảng, phần tử rỗng) thì không vỡ', () => {
    expect(locGoiY('xin chào', MON)).toEqual([])
    expect(locGoiY(null, MON)).toEqual([])
    expect(locGoiY([null, 42, {}, { maMon: '2' }], MON)).toEqual([{ maMon: 2, lyDo: '' }])
  })

  it('chỉ giữ món đúng chế độ ăn', () => {
    const tuAI = [{ maMon: 1 }, { maMon: 4 }, { maMon: 7 }]
    expect(locGoiY(tuAI, MON, { cheDoAn: 'An chay' }).map((g) => g.maMon)).toEqual([4, 7])
  })

  it('ngân sách là giá tối đa MỖI MÓN (PA2 F1): bỏ món đắt hơn', () => {
    const tuAI = [{ maMon: 2 }, { maMon: 1 }, { maMon: 8 }] // 65k, 55k, 15k
    const kq = locGoiY(tuAI, MON, { nganSach: 55000 })
    expect(kq.map((g) => g.maMon)).toEqual([1, 8]) // 55k bằng ngân sách vẫn giữ
  })

  it('tối đa 5 món', () => {
    const tuAI = [1, 2, 4, 6, 7, 8].map((maMon) => ({ maMon }))
    expect(locGoiY(tuAI, MON)).toHaveLength(5)
  })

  it('cắt lý do quá dài', () => {
    const kq = locGoiY([{ maMon: 1, lyDo: 'a'.repeat(500) }], MON)
    expect(kq[0].lyDo).toHaveLength(200)
  })
})

describe('goiYDuPhong — gợi ý không cần AI', () => {
  it('ưu tiên món trùng nhiều thẻ vị, chỉ món còn bán', () => {
    const kq = goiYDuPhong(MON, { theVi: ['Cay', 'Man'] })
    // Món 6 và 2 trùng 2 thẻ (6 rẻ hơn nên đứng trước), rồi tới món trùng 1 thẻ. Món 5 bị ẩn nên không có.
    expect(kq.map((g) => g.maMon)).toEqual([6, 2, 8, 1])
  })

  it('tôn trọng ngân sách mỗi món và chế độ ăn', () => {
    const kq = goiYDuPhong(MON, { theVi: ['Ngot'], cheDoAn: 'An chay', nganSach: 30000 })
    expect(kq.map((g) => g.maMon)).toEqual([7]) // món 4 giá 50k > 30k nên bị loại
    expect(goiYDuPhong(MON, { theVi: ['Ngot'], nganSach: 60000 }).map((g) => g.maMon)).toEqual([7, 4])
  })
})

describe('coTieuChi — phải chọn ít nhất một tiêu chí (U006 2a)', () => {
  it.each([
    [{}, false],
    [{ theVi: [], ghiChu: '   ' }, false],
    [{ theVi: ['Cay'] }, true],
    [{ cheDoAn: 'Ăn chay' }, true],
    [{ nganSach: 50000 }, true],
    [{ ghiChu: 'ít dầu' }, true],
  ])('%j → %s', (yeuCau, mongDoi) => expect(coTieuChi(yeuCau)).toBe(mongDoi))
})

describe('chayCoHanGio — giới hạn 10 giây (F8)', () => {
  it('quá giờ thì báo HET_GIO và ra hiệu huỷ request', async () => {
    vi.useFakeTimers() // giả lập đồng hồ để test không phải chờ 10 giây thật
    let tinHieu
    const viecCham = (signal) => {
      tinHieu = signal
      return new Promise(() => {}) // không bao giờ xong
    }
    const ketQua = chayCoHanGio(viecCham, 10_000)
    vi.advanceTimersByTime(10_000)
    await expect(ketQua).rejects.toMatchObject({ ma: 'HET_GIO' })
    expect(tinHieu.aborted).toBe(true)
    vi.useRealTimers()
  })
})

describe('goiYMon — luồng đầy đủ', () => {
  it('AI trả kết quả tốt → dùng kết quả AI', async () => {
    const goiAI = async () => [{ maMon: 2, lyDo: 'hợp vị cay' }]
    expect(await goiYMon({ theVi: ['Cay'] }, { dsMon: MON, goiAI })).toEqual({
      goiY: [{ maMon: 2, lyDo: 'hợp vị cay' }],
      duPhong: false,
    })
  })

  it('AI lỗi → dùng dự phòng và ghi log', async () => {
    const goiAI = async () => { throw new Error('API key sai') }
    const ghiLog = vi.fn()
    const kq = await goiYMon({ theVi: ['Ngot'] }, { dsMon: MON, goiAI, ghiLog })
    expect(kq.duPhong).toBe(true)
    expect(kq.goiY.map((g) => g.maMon)).toEqual([7, 4])
    expect(ghiLog).toHaveBeenCalledOnce()
  })

  it('AI chỉ trả món không hợp lệ → vẫn có gợi ý dự phòng', async () => {
    const goiAI = async () => [{ maMon: 999 }, { maMon: 3 }]
    const kq = await goiYMon({ theVi: ['Man'] }, { dsMon: MON, goiAI })
    expect(kq.duPhong).toBe(true)
    expect(kq.goiY.length).toBeGreaterThan(0)
  })
})
