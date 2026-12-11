// Kiểm tra cách gọi Claude mà KHÔNG gọi API thật (không tốn tiền, không cần key):
// truyền vào một "client giả" ghi lại tham số và trả phản hồi dựng sẵn.
import { describe, it, expect } from 'vitest'
import { taoNhaCungCapClaude } from './nhaCungCap.claude.js'
import { MON_MAU } from '../menu/duLieuMau.js'

function clientGia(phanHoi) {
  const daGui = []
  const ghi = async (thamSo, tuyChon) => {
    daGui.push({ thamSo, tuyChon })
    return phanHoi
  }
  return { daGui, beta: { messages: { parse: ghi, create: ghi } } }
}

describe('taoNhaCungCapClaude', () => {
  it('gợi ý: dùng model, effort low, structured output, fallback; chỉ gửi món còn bán', async () => {
    const client = clientGia({ stop_reason: 'end_turn', parsed_output: { goiY: [{ maMon: 102, lyDo: 'Cay' }] } })
    const ai = taoNhaCungCapClaude({ model: 'claude-opus-5-5', client })
    const signal = new AbortController().signal
    const kq = await ai.goiYMon({ theVi: ['Cay'], ngonNgu: 'vi', ghiChu: 'ít dầu' }, MON_MAU, signal)

    expect(kq).toEqual([{ maMon: 102, lyDo: 'Cay' }])
    const { thamSo, tuyChon } = client.daGui[0]
    expect(thamSo.model).toBe('claude-opus-5-5')
    expect(thamSo.output_config.effort).toBe('low')
    expect(thamSo.output_config.format.type).toBe('json_schema')
    expect(thamSo.fallbacks).toBe('default')
    expect(thamSo.betas).toEqual(['server-side-fallback-2026-07-01'])
    expect(tuyChon.signal).toBe(signal) // để huỷ được khi quá 10 giây
    const noiDung = thamSo.messages[0].content
    expect(noiDung).not.toContain('"maMon":201') // món Hết không gửi cho AI
    expect(noiDung).not.toContain('"maMon":203') // món Ẩn không gửi cho AI
    expect(noiDung).toContain('<ghi_chu>ít dầu</ghi_chu>')
  })

  it('model Haiku: không gửi fallbacks (Haiku không hỗ trợ)', async () => {
    const client = clientGia({ stop_reason: 'end_turn', parsed_output: { goiY: [] } })
    await taoNhaCungCapClaude({ model: 'claude-haiku-5-5', client }).goiYMon({}, MON_MAU)
    expect(client.daGui[0].thamSo.fallbacks).toBeUndefined()
    expect(client.daGui[0].thamSo.betas).toBeUndefined()
  })

  it('model từ chối (refusal) → ném lỗi để chuyển sang dự phòng', async () => {
    const client = clientGia({ stop_reason: 'refusal', content: [] })
    const ai = taoNhaCungCapClaude({ model: 'claude-opus-5-5', client })
    await expect(ai.goiYMon({}, MON_MAU)).rejects.toMatchObject({ ma: 'AI_TU_CHOI' })
    await expect(ai.hoiDap('?', MON_MAU[0], 'vi')).rejects.toMatchObject({ ma: 'AI_TU_CHOI' })
  })

  it('không đọc được JSON → ném lỗi', async () => {
    const client = clientGia({ stop_reason: 'end_turn', parsed_output: null })
    await expect(taoNhaCungCapClaude({ model: 'claude-opus-5-5', client }).goiYMon({}, MON_MAU)).rejects.toMatchObject({
      ma: 'AI_SAI_DINH_DANG',
    })
  })

  it('hỏi đáp: ghép các khối text, bỏ khối khác', async () => {
    const client = clientGia({
      stop_reason: 'end_turn',
      content: [
        { type: 'thinking', thinking: '' },
        { type: 'text', text: 'Phở bò ' },
        { type: 'text', text: 'không cay.' },
      ],
    })
    const traLoi = await taoNhaCungCapClaude({ model: 'claude-opus-5-5', client }).hoiDap('Is it spicy?', MON_MAU[0], 'en')
    expect(traLoi).toBe('Phở bò không cay.')
    const noiDung = client.daGui[0].thamSo.messages[0].content
    expect(noiDung).toContain('English')
    // F5: chỉ gửi dữ liệu của ĐÚNG món được hỏi
    expect(noiDung).toContain('Rare beef pho')
    expect(noiDung).not.toContain('Hue spicy beef noodles')
  })
})
