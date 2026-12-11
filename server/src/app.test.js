// Test API phía khách của Người B (B-01, B-02, B-08, B-10) bằng supertest:
// gửi HTTP thật vào ứng dụng Express nhưng không cần mở cổng mạng, không cần CSDL.
// Tên trường, mã lỗi theo PA3 mục 6 (snake_case, lỗi dạng { code, message }).
import { describe, it, expect } from 'vitest'
import request from 'supertest'
import pino from 'pino'
import { taoUngDung } from './app.js'
import { taoKhoThietBiBoNho } from './modules/thiet-bi/thietBi.repository.js'
import { taoKhoMenuBoNho } from './modules/menu/menu.repository.js'
import { taoKhoBanBoNho } from './modules/menu/ban.repository.js'
import { taoKhoLuotAiBoNho } from './modules/ai/luotAi.repository.js'
import { taoNhaCungCapGia } from './modules/ai/nhaCungCap.gia.js'

const ORIGIN = 'http://localhost:5173'

function taoApp({ cheDoAi = 'binh-thuong', luotThietBi = 20, luotIp = 60 } = {}) {
  return taoUngDung({
    kho: { thietBi: taoKhoThietBiBoNho(), menu: taoKhoMenuBoNho(), ban: taoKhoBanBoNho(), luotAi: taoKhoLuotAiBoNho() },
    nhaCungCapAi: taoNhaCungCapGia({ cheDo: cheDoAi, thoiGianCham: 50 }),
    cauHinh: { nguonChoPhep: [ORIGIN], laProduction: false, luotAiMoiThietBi: luotThietBi, luotAiMoiIp: luotIp },
    log: pino({ level: 'silent' }),
  })
}

/** Lấy giá trị cookie từ header Set-Cookie */
const layCookie = (res, ten) => (res.headers['set-cookie'] || []).find((c) => c.startsWith(`${ten}=`))

describe('B-01 device_token', () => {
  it('lần đầu: cấp cookie HttpOnly, SameSite=Lax', async () => {
    const res = await request(taoApp()).get('/api/menu')
    const cookie = layCookie(res, 'device_token')
    expect(cookie).toBeTruthy()
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/)
  })

  it('lần sau gửi lại cookie: không cấp token mới', async () => {
    const agent = request.agent(taoApp()) // agent giữ cookie như trình duyệt
    await agent.get('/api/menu')
    const lan2 = await agent.get('/api/menu')
    expect(layCookie(lan2, 'device_token')).toBeUndefined()
  })

  it('cookie giả mạo / không có trong CSDL: cấp token mới', async () => {
    const res = await request(taoApp()).get('/api/menu').set('Cookie', 'device_token=abc')
    expect(layCookie(res, 'device_token')).toBeTruthy()
  })
})

describe('B-01 kiểm tra Origin cho yêu cầu ghi', () => {
  it('không có Origin → 403 SAI_NGUON', async () => {
    const res = await request(taoApp()).put('/api/thiet-bi/ngon-ngu').send({ ngon_ngu: 'en' })
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('SAI_NGUON')
  })

  it('Origin lạ → 403', async () => {
    const res = await request(taoApp())
      .put('/api/thiet-bi/ngon-ngu')
      .set('Origin', 'https://trang-la.example')
      .send({ ngon_ngu: 'en' })
    expect(res.status).toBe(403)
  })

  it('GET không cần Origin', async () => {
    expect((await request(taoApp()).get('/api/menu')).status).toBe(200)
  })
})

describe('B-02 thực đơn và ngôn ngữ', () => {
  it('không gửi món Ẩn, vẫn gửi món Hết; tên trường và giá trị theo PA3', async () => {
    const res = await request(taoApp()).get('/api/menu')
    const ma = res.body.mon.map((m) => m.ma_mon)
    expect(ma).not.toContain(203) // Ẩn
    expect(res.body.mon.find((m) => m.ma_mon === 201).tinh_trang).toBe('Hết')
    expect(res.body.mon.find((m) => m.ma_mon === 104)).toMatchObject({
      ten: 'Đậu hũ sốt cà chua',
      gia: 50000,
      the_vi: ['Ngọt', 'Mặn'],
      che_do_an: 'Ăn chay',
      tinh_trang: 'Còn',
    })
    expect(res.body.danh_muc).toHaveLength(3)
  })

  it('?lang=en: tên tiếng Anh; món chưa có bản EN thì dùng tiếng Việt', async () => {
    const res = await request(taoApp()).get('/api/menu?lang=en')
    expect(res.body.mon.find((m) => m.ma_mon === 101).ten).toBe('Rare beef pho')
    expect(res.body.mon.find((m) => m.ma_mon === 103).ten).toBe('Cơm chiên hải sản')
    expect(res.body.danh_muc[0].ten).toBe('Main dishes')
  })

  it('PUT ngôn ngữ → 204, lưu theo thiết bị; GET không có lang tự dùng tiếng Anh', async () => {
    const agent = request.agent(taoApp())
    const doi = await agent.put('/api/thiet-bi/ngon-ngu').set('Origin', ORIGIN).send({ ngon_ngu: 'en' })
    expect(doi.status).toBe(204)
    const menu = await agent.get('/api/menu')
    expect(menu.body.mon.find((m) => m.ma_mon === 101).ten).toBe('Rare beef pho')
    // Thiết bị khác vẫn là tiếng Việt
    const khac = await request(taoApp()).get('/api/menu')
    expect(khac.body.mon.find((m) => m.ma_mon === 101).ten).toBe('Phở bò tái')
  })

  it('ngôn ngữ không hỗ trợ → 400', async () => {
    const res = await request(taoApp()).put('/api/thiet-bi/ngon-ngu').set('Origin', ORIGIN).send({ ngon_ngu: 'fr' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('DU_LIEU_KHONG_HOP_LE')
    expect(res.body.truong_sai).toEqual(['ngon_ngu'])
    expect((await request(taoApp()).get('/api/menu?lang=fr')).status).toBe(400)
  })

  it('?ban= không tồn tại hoặc Ngừng sử dụng → 404 BAN_KHONG_HOP_LE', async () => {
    const app = taoApp()
    expect((await request(app).get('/api/menu?ban=3')).status).toBe(200)
    expect((await request(app).get('/api/menu?ban=5')).status).toBe(200)
    const khongCo = await request(app).get('/api/menu?ban=77')
    expect(khongCo.status).toBe(404)
    expect(khongCo.body.code).toBe('BAN_KHONG_HOP_LE')
    expect((await request(app).get('/api/menu?ban=9')).status).toBe(404) // Ngừng sử dụng
    expect((await request(app).get('/api/menu?ban=abc')).status).toBe(400)
  })
})

describe('B-08 / B-10 gợi ý món (U006)', () => {
  const goiY = (agent, body) => agent.post('/api/ai/goi-y').set('Origin', ORIGIN).send(body)

  it('AI giả trả lẫn món bịa và món Hết → server lọc bỏ; có lưu ý dị ứng', async () => {
    const res = await goiY(request(taoApp()), { khau_vi: ['Ngọt', 'Chua'] })
    expect(res.status).toBe(200)
    expect(res.body.du_phong).toBe(false)
    const ma = res.body.goi_y.map((g) => g.ma_mon)
    expect(ma).not.toContain(9999)
    expect(ma).not.toContain(201)
    expect(ma.length).toBeGreaterThan(0)
    expect(res.body.goi_y[0].ly_do).toMatch(/Ngọt/)
    expect(res.body.so_luot_con_lai).toBe(19)
    expect(res.body.luu_y_di_ung).toMatch(/dị ứng/)
  })

  it('lọc theo chế độ ăn (không phân biệt cách lưu dấu Unicode)', async () => {
    const res = await goiY(request(taoApp()), { khau_vi: ['Ngọt'], che_do_an: 'Ăn chay'.normalize('NFD') })
    expect(res.body.goi_y.map((g) => g.ma_mon).sort()).toEqual([104, 301, 302])
  })

  it('ngân sách là giá tối đa mỗi món (F1)', async () => {
    const res = await goiY(request(taoApp()), { khau_vi: ['Ngọt'], ngan_sach: 30000 })
    expect(res.body.goi_y.map((g) => g.ma_mon).sort()).toEqual([301, 302]) // 104 giá 50k bị loại
  })

  it('chưa chọn tiêu chí nào → 400 CHUA_CHON_TIEU_CHI, không trừ lượt (U006 2a)', async () => {
    const agent = request.agent(taoApp())
    const res = await goiY(agent, { khau_vi: [], ghi_chu: '  ' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('CHUA_CHON_TIEU_CHI')
    expect((await agent.get('/api/ai/luot')).body.so_luot_con_lai).toBe(20)
  })

  // Chế độ "cham" (quá 10 giây) được test bằng đồng hồ giả trong goiY.test.js / hoiDap.test.js
  // để không phải chờ 10 giây thật.
  it.each(['loi', 'du-lieu-bay'])('AI chế độ "%s" → vẫn có gợi ý dự phòng kèm thẻ vị trùng', async (cheDo) => {
    const res = await goiY(request(taoApp({ cheDoAi: cheDo })), { khau_vi: ['Cay'] })
    expect(res.status).toBe(200)
    expect(res.body.du_phong).toBe(true)
    expect(res.body.goi_y).toEqual([{ ma_mon: 102, ly_do: '', the_vi_trung: ['Cay'] }])
  })

  it('dữ liệu gửi lên sai → 400', async () => {
    const app = taoApp()
    expect((await goiY(request(app), { khau_vi: ['Đắng'] })).status).toBe(400)
    expect((await goiY(request(app), { ngan_sach: -5 })).status).toBe(400)
    expect((await goiY(request(app), { ghi_chu: 'x'.repeat(201) })).status).toBe(400)
  })

  it('JSON hỏng → 400', async () => {
    const res = await request(taoApp())
      .post('/api/ai/goi-y')
      .set('Origin', ORIGIN)
      .set('Content-Type', 'application/json')
      .send('{hong')
    expect(res.status).toBe(400)
  })
})

describe('B-08 giới hạn lượt (F9)', () => {
  it('hết lượt → 429 HET_LUOT_AI nhưng vẫn kèm gợi ý cơ bản (U006 1a)', async () => {
    const agent = request.agent(taoApp({ luotThietBi: 2 }))
    const gui = () => agent.post('/api/ai/goi-y').set('Origin', ORIGIN).send({ khau_vi: ['Cay'] })
    expect((await gui()).body.so_luot_con_lai).toBe(1)
    expect((await gui()).body.so_luot_con_lai).toBe(0)
    const lan3 = await gui()
    expect(lan3.status).toBe(429)
    expect(lan3.body).toMatchObject({ code: 'HET_LUOT_AI', so_luot_con_lai: 0, du_phong: true })
    expect(lan3.body.goi_y.map((g) => g.ma_mon)).toEqual([102])
    expect((await agent.get('/api/ai/luot')).body.so_luot_con_lai).toBe(0)
  })

  it('xoá cookie để lấy token mới vẫn bị chặn theo IP', async () => {
    const app = taoApp({ luotThietBi: 20, luotIp: 2 })
    const gui = () => request(app).post('/api/ai/goi-y').set('Origin', ORIGIN).send({ khau_vi: ['Cay'] }) // mỗi lần = thiết bị mới
    await gui()
    await gui()
    expect((await gui()).status).toBe(429)
  })

  it('chặn spam: quá 10 yêu cầu/phút → 429 GUI_QUA_NHANH', async () => {
    const agent = request.agent(taoApp())
    for (let i = 0; i < 10; i++) await agent.get('/api/ai/luot')
    const res = await agent.get('/api/ai/luot')
    expect(res.status).toBe(429)
    expect(res.body.code).toBe('GUI_QUA_NHANH')
  })
})

describe('B-08 hỏi đáp về một món (U007)', () => {
  const hoi = (agent, body) => agent.post('/api/ai/hoi-dap').set('Origin', ORIGIN).send(body)

  it('câu hỏi thường → AI trả lời về đúng món đó, trừ 1 lượt', async () => {
    const res = await hoi(request(taoApp()), { ma_mon: 102, cau_hoi: 'Món này cay không?' })
    expect(res.status).toBe(200)
    expect(res.body.loai).toBe('ai')
    expect(res.body.tra_loi).toContain('Bún bò Huế')
    expect(res.body.so_luot_con_lai).toBe(19)
    expect(res.body.luu_y_di_ung).toBeTruthy()
  })

  it('câu hỏi dị ứng → trả lời cố định, KHÔNG trừ lượt', async () => {
    const res = await hoi(request(taoApp()), { ma_mon: 201, cau_hoi: 'Tôi bị dị ứng đậu phộng, ăn được không?' })
    expect(res.body.loai).toBe('di-ung')
    expect(res.body.tra_loi).toMatch(/nhân viên/)
    expect(res.body.so_luot_con_lai).toBe(20)
  })

  it('món không có hoặc đang Ẩn → 404 KHONG_TIM_THAY_MON', async () => {
    const app = taoApp()
    expect((await hoi(request(app), { ma_mon: 777, cau_hoi: 'Gì vậy?' })).body.code).toBe('KHONG_TIM_THAY_MON')
    expect((await hoi(request(app), { ma_mon: 203, cau_hoi: 'Gì vậy?' })).status).toBe(404)
  })

  it('thiếu ma_mon, câu hỏi quá 300 ký tự hoặc rỗng → 400', async () => {
    expect((await hoi(request(taoApp()), { cau_hoi: 'Gì vậy?' })).status).toBe(400)
    expect((await hoi(request(taoApp()), { ma_mon: 101, cau_hoi: 'a'.repeat(301) })).status).toBe(400)
    expect((await hoi(request(taoApp()), { ma_mon: 101, cau_hoi: '   ' })).status).toBe(400)
  })

  it('AI lỗi → hiện mô tả và nguyên liệu có sẵn của món, theo ngôn ngữ (U007 3a)', async () => {
    const res = await hoi(request(taoApp({ cheDoAi: 'loi' })), { ma_mon: 101, cau_hoi: 'What is it?', lang: 'en' })
    expect(res.body.loai).toBe('du-phong')
    expect(res.body.tra_loi).toMatch(/^Rare beef pho: Bone broth.*Ingredients:/)
  })

  it('hết lượt → 429 kèm mô tả có sẵn của món, không gọi AI (U007 1a)', async () => {
    const agent = request.agent(taoApp({ luotThietBi: 1 }))
    await hoi(agent, { ma_mon: 101, cau_hoi: 'Món này là gì?' })
    const res = await hoi(agent, { ma_mon: 101, cau_hoi: 'Ăn kèm gì?' })
    expect(res.status).toBe(429)
    expect(res.body).toMatchObject({ code: 'HET_LUOT_AI', loai: 'het-luot', so_luot_con_lai: 0 })
    expect(res.body.tra_loi).toMatch(/^Phở bò tái: Nước dùng/)
  })
})

it('đường dẫn không có → 404 JSON', async () => {
  const res = await request(taoApp()).get('/api/khong-co')
  expect(res.status).toBe(404)
  expect(res.body.code).toBe('KHONG_TIM_THAY')
})
