// Kiểm tra câu SQL của các repository trên PostgreSQL THẬT.
// PGlite là PostgreSQL biên dịch sang WebAssembly, chạy ngay trong Node — không cần cài
// PostgreSQL hay Docker. Mỗi test tạo CSDL mới từ db/tam-thoi-phan-B.sql.
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import request from 'supertest'
import pino from 'pino'
import { taoKhoThietBiPg } from '../modules/thiet-bi/thietBi.repository.js'
import { taoKhoMenuPg } from '../modules/menu/menu.repository.js'
import { taoKhoBanPg } from '../modules/menu/ban.repository.js'
import { taoKhoLuotAiPg } from '../modules/ai/luotAi.repository.js'
import { taoNhaCungCapGia } from '../modules/ai/nhaCungCap.gia.js'
import { taoUngDung } from '../app.js'

const SQL = readFileSync(fileURLToPath(new URL('../../../db/tam-thoi-phan-B.sql', import.meta.url)), 'utf8')

let db
beforeEach(async () => {
  db = new PGlite()
  await db.exec(SQL)
})

describe('menu.repository (PostgreSQL)', () => {
  it('đọc món, đổi giá trị có dấu sang mã không dấu, giá là số', async () => {
    const dsMon = await taoKhoMenuPg(db).layTatCaMon()
    expect(dsMon).toHaveLength(9)
    const bunBo = dsMon.find((m) => m.maMon === 102)
    expect(bunBo).toMatchObject({ gia: 65000, mucCay: 2, tinhTrang: 'Con', hienThi: 'Hien', tenAnh: 'Hue spicy beef noodles' })
    expect(bunBo.theVi.sort()).toEqual(['Cay', 'Man'])
    expect(dsMon.find((m) => m.maMon === 201).tinhTrang).toBe('Het')
    expect(dsMon.find((m) => m.maMon === 203).hienThi).toBe('An')
    expect(dsMon.find((m) => m.maMon === 104).theVi.sort()).toEqual(['Man', 'Ngot'])
    expect(dsMon.find((m) => m.maMon === 203).theVi).toEqual([]) // món không có thẻ vị
  })

  it('đọc danh mục', async () => {
    expect(await taoKhoMenuPg(db).layDanhMuc()).toEqual([
      { maDanhMuc: 1, tenViet: 'Món chính', tenAnh: 'Main dishes' },
      { maDanhMuc: 2, tenViet: 'Khai vị', tenAnh: 'Starters' },
      { maDanhMuc: 3, tenViet: 'Đồ uống', tenAnh: 'Drinks' },
    ])
  })
})

describe('ban.repository (PostgreSQL)', () => {
  it('bàn có và đang dùng → hợp lệ; không có hoặc Ngừng sử dụng → không', async () => {
    const kho = taoKhoBanPg(db)
    expect(await kho.hopLe(3)).toBe(true)
    expect(await kho.hopLe(5)).toBe(true)
    expect(await kho.hopLe(9)).toBe(false)
    expect(await kho.hopLe(77)).toBe(false)
  })
})

describe('thietBi.repository (PostgreSQL)', () => {
  it('tạo rồi tìm thấy (ngôn ngữ mặc định vi); tạo trùng không lỗi; đổi ngôn ngữ', async () => {
    const kho = taoKhoThietBiPg(db)
    expect(await kho.lay('t1')).toBeNull()
    await kho.tao('t1')
    await kho.tao('t1')
    expect(await kho.lay('t1')).toEqual({ ngonNgu: 'vi' })
    await kho.datNgonNgu('t1', 'en')
    expect(await kho.lay('t1')).toEqual({ ngonNgu: 'en' })
  })

  it('CSDL chặn ngôn ngữ ngoài vi/en (CHECK)', async () => {
    const kho = taoKhoThietBiPg(db)
    await kho.tao('t1')
    await expect(kho.datNgonNgu('t1', 'fr')).rejects.toThrow()
  })
})

describe('luotAi.repository (PostgreSQL)', () => {
  it('ghi đến mức tối đa rồi trả null; lượt cũ hơn 24 giờ không tính và bị dọn', async () => {
    await taoKhoThietBiPg(db).tao('t1')
    const kho = taoKhoLuotAiPg(db)
    expect(await kho.ghiNeuCon('t1', 2)).toBe(1)
    expect(await kho.ghiNeuCon('t1', 2)).toBe(2)
    expect(await kho.ghiNeuCon('t1', 2)).toBeNull()
    expect(await kho.daDung('t1')).toBe(2)

    // Giả lập: một lượt đã cách đây 25 giờ → không còn tính
    await db.query(`UPDATE luot_hoi_ai SET thoi_gian = NOW() - INTERVAL '25 hours'
                    WHERE ma_luot = (SELECT min(ma_luot) FROM luot_hoi_ai)`)
    expect(await kho.daDung('t1')).toBe(1)
    expect(await kho.ghiNeuCon('t1', 2)).toBe(2)

    await kho.donDep()
    const { rows } = await db.query('SELECT count(*)::int AS n FROM luot_hoi_ai')
    expect(rows[0].n).toBe(2) // dòng cũ đã bị xoá
  })

  it('nhiều yêu cầu cùng lúc không vượt quá giới hạn', async () => {
    await taoKhoThietBiPg(db).tao('t1')
    const kho = taoKhoLuotAiPg(db)
    const kq = await Promise.all(Array.from({ length: 6 }, () => kho.ghiNeuCon('t1', 3)))
    expect(kq.filter((x) => x !== null)).toHaveLength(3)
    expect(await kho.daDung('t1')).toBe(3)
  })
})

it('toàn bộ API chạy được trên PostgreSQL', async () => {
  const app = taoUngDung({
    kho: { thietBi: taoKhoThietBiPg(db), menu: taoKhoMenuPg(db), ban: taoKhoBanPg(db), luotAi: taoKhoLuotAiPg(db) },
    nhaCungCapAi: taoNhaCungCapGia(),
    cauHinh: { nguonChoPhep: ['http://x'], laProduction: false, luotAiMoiThietBi: 20, luotAiMoiIp: 60 },
    log: pino({ level: 'silent' }),
  })
  const agent = request.agent(app)
  expect((await agent.put('/api/thiet-bi/ngon-ngu').set('Origin', 'http://x').send({ ngon_ngu: 'en' })).status).toBe(204)
  const menu = await agent.get('/api/menu?ban=3')
  expect(menu.status).toBe(200)
  expect(menu.body.mon.find((m) => m.ma_mon === 101).ten).toBe('Rare beef pho') // lấy ngôn ngữ đã lưu
  expect(menu.body.mon.map((m) => m.ma_mon)).not.toContain(203)
  const goiY = await agent.post('/api/ai/goi-y').set('Origin', 'http://x').send({ khau_vi: ['Cay'] })
  expect(goiY.body).toMatchObject({ du_phong: false, so_luot_con_lai: 19 })
  const hoi = await agent.post('/api/ai/hoi-dap').set('Origin', 'http://x').send({ ma_mon: 102, cau_hoi: 'Spicy?' })
  expect(hoi.body).toMatchObject({ loai: 'ai', so_luot_con_lai: 18 })
  const { rows } = await db.query('SELECT count(*)::int AS n FROM luot_hoi_ai')
  expect(rows[0].n).toBe(2)
})
