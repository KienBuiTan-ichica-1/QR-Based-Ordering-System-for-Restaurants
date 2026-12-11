import { describe, it, expect, vi, afterEach } from 'vitest'
import { laCauHoiDiUng, thongTinCoSan, traLoiCauHoi, TRA_LOI_TOI_DA } from './hoiDap.js'
import { taoNhaCungCapGia } from './nhaCungCap.gia.js'
import { taoGioiHanLuot } from './gioiHanLuot.js'
import { taoKhoLuotAiBoNho } from './luotAi.repository.js'
import { MON_MAU } from '../menu/duLieuMau.js'

const PHO = MON_MAU.find((m) => m.maMon === 101)

afterEach(() => vi.useRealTimers())

describe('laCauHoiDiUng', () => {
  it.each([
    'Tôi bị dị ứng tôm',
    'DỊ ỨNG hải sản',
    'di ung dau phong',
    'Is this dish allergy-friendly?',
    'Does it contain peanuts?',
    'Tôi dị ứng'.normalize('NFD'), // dấu lưu kiểu tổ hợp
  ])('"%s" → là câu hỏi dị ứng', (c) => expect(laCauHoiDiUng(c)).toBe(true))

  it.each(['Món nào cay nhất?', 'What is pho?'])('"%s" → không phải', (c) => expect(laCauHoiDiUng(c)).toBe(false))
})

describe('traLoiCauHoi', () => {
  it('AI chậm quá 10 giây → dự phòng (dùng đồng hồ giả, không chờ thật)', async () => {
    vi.useFakeTimers()
    const ai = taoNhaCungCapGia({ cheDo: 'cham', thoiGianCham: 60_000 })
    const hua = traLoiCauHoi('Phở có gì?', PHO, 'vi', { hoiAI: ai.hoiDap })
    await vi.advanceTimersByTimeAsync(10_000)
    // U007 3a: AI lỗi/quá giờ → hiện mô tả và nguyên liệu có sẵn của món
    expect(await hua).toEqual({ traLoi: thongTinCoSan(PHO, 'vi'), loai: 'du-phong' })
  })

  it('AI trả về không phải chuỗi → dự phòng', async () => {
    const ai = taoNhaCungCapGia({ cheDo: 'du-lieu-bay' })
    expect((await traLoiCauHoi('x', PHO, 'en', { hoiAI: ai.hoiDap })).loai).toBe('du-phong')
  })

  it('câu trả lời quá dài bị cắt', async () => {
    const hoiAI = async () => 'a'.repeat(2000)
    const kq = await traLoiCauHoi('x', PHO, 'vi', { hoiAI })
    expect(kq.traLoi).toHaveLength(TRA_LOI_TOI_DA)
  })

  it('câu hỏi dị ứng: không gọi AI', async () => {
    const hoiAI = vi.fn()
    const kq = await traLoiCauHoi('allergic to nuts?', PHO, 'en', { hoiAI })
    expect(kq.loai).toBe('di-ung')
    expect(hoiAI).not.toHaveBeenCalled()
  })

  it('ghi log lỗi nhưng không có nội dung câu hỏi', async () => {
    const ghiLog = vi.fn()
    const hoiAI = async () => {
      throw Object.assign(new Error('mạng lỗi'), { ma: 'X' })
    }
    await traLoiCauHoi('bí mật của khách', PHO, 'vi', { hoiAI, ghiLog })
    expect(JSON.stringify(ghiLog.mock.calls)).not.toContain('bí mật')
  })
})

describe('thongTinCoSan', () => {
  it('ghép tên, mô tả, nguyên liệu theo ngôn ngữ', () => {
    expect(thongTinCoSan(PHO, 'vi')).toBe('Phở bò tái: Nước dùng hầm xương 12 tiếng. Nguyên liệu: Bánh phở, bò tái, hành, rau thơm.')
    expect(thongTinCoSan(PHO, 'en')).toMatch(/^Rare beef pho: .*Ingredients: /)
  })

  it('món chưa có mô tả → mời hỏi nhân viên', () => {
    const mon = { ...PHO, moTaViet: null, nguyenLieuViet: null }
    expect(thongTinCoSan(mon, 'vi')).toMatch(/hỏi nhân viên/)
  })
})

describe('gioiHanLuot (24 giờ gần nhất)', () => {
  it('đủ 24 giờ sau lượt đầu thì lượt đó hết tính; IP cũng vậy', async () => {
    let bayGio = Date.parse('2026-12-11T08:00:00Z')
    const dongHo = () => bayGio
    const gh = taoGioiHanLuot({ khoLuot: taoKhoLuotAiBoNho({ bayGio: dongHo }), toiDaThietBi: 1, toiDaIp: 1, bayGio: dongHo })
    expect(await gh.dungLuot('t1', '1.1.1.1')).toBe(0)
    await expect(gh.dungLuot('t2', '1.1.1.1')).rejects.toMatchObject({ code: 'HET_LUOT_AI', status: 429 })
    bayGio += 23 * 60 * 60 * 1000 // 23 giờ sau: chưa đủ 24 giờ
    await expect(gh.dungLuot('t1', '2.2.2.2')).rejects.toMatchObject({ code: 'HET_LUOT_AI' })
    bayGio += 60 * 60 * 1000 + 1 // vừa quá 24 giờ
    expect(await gh.dungLuot('t1', '1.1.1.1')).toBe(0)
    expect(await gh.conLai('t1')).toBe(0)
  })
})
