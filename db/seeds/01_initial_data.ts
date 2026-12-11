import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Knex } from 'knex';

/**
 * Dữ liệu mẫu bám theo PA4 mục 2.3 (tài khoản theo vai trò, thẻ vị cố định,
 * danh mục, món mẫu và bàn mẫu). Chạy lặp lại an toàn (idempotent).
 */
export async function seed(knex: Knex): Promise<void> {
  // 1. Thẻ vị cố định (PA3 mục 4.2.6)
  const theViList = [
    { ma_code: 'Cay', nhan_viet: 'Cay', nhan_anh: 'Spicy' },
    { ma_code: 'Ngọt', nhan_viet: 'Ngọt', nhan_anh: 'Sweet' },
    { ma_code: 'Chua', nhan_viet: 'Chua', nhan_anh: 'Sour' },
    { ma_code: 'Mặn', nhan_viet: 'Mặn', nhan_anh: 'Savory' },
  ];
  for (const tv of theViList) {
    await knex('the_vi').insert(tv).onConflict('ma_code').ignore();
  }

  // 2. Tài khoản nhân viên mẫu (PA4 mục 2.3)
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'Password@123';
  const passwordHash = await bcrypt.hash(defaultPassword, 10);

  const staffList = [
    {
      ten_dang_nhap: 'quanly01',
      mat_khau_bam: passwordHash,
      ho_ten: 'Nguyễn Minh Hoàng',
      vai_tro: 'quản lý',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
    {
      ten_dang_nhap: 'thungan01',
      mat_khau_bam: passwordHash,
      ho_ten: 'Bùi Tấn Kiên',
      vai_tro: 'thu ngân',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
    {
      ten_dang_nhap: 'bep01',
      mat_khau_bam: passwordHash,
      ho_ten: 'Nguyễn Dương Hoàng Phi',
      vai_tro: 'bếp',
      trang_thai: 'Mở',
      can_doi_mat_khau: false,
    },
  ];
  for (const s of staffList) {
    await knex('tai_khoan_nhan_vien').insert(s).onConflict('ten_dang_nhap').ignore();
  }

  // 3. Danh mục mẫu
  const existingCategories = await knex('danh_muc').select('*');
  let dmMonChinhId: number;
  let dmKhaiViId: number;
  let dmDoUongId: number;

  if (existingCategories.length === 0) {
    const inserted = await knex('danh_muc')
      .insert([
        { ten_viet: 'Món chính', ten_anh: 'Main Dishes' },
        { ten_viet: 'Khai vị', ten_anh: 'Appetizers' },
        { ten_viet: 'Đồ uống', ten_anh: 'Drinks' },
      ])
      .returning('*');
    dmMonChinhId = inserted[0].ma_danh_muc;
    dmKhaiViId = inserted[1].ma_danh_muc;
    dmDoUongId = inserted[2].ma_danh_muc;
  } else {
    dmMonChinhId = existingCategories[0].ma_danh_muc;
    dmKhaiViId = existingCategories[1]?.ma_danh_muc ?? dmMonChinhId;
    dmDoUongId = existingCategories[2]?.ma_danh_muc ?? dmMonChinhId;
  }

  // 4. Món mẫu theo PA4 mục 2.3
  const existingDishes = await knex('mon').count<{ count: string }[]>('* as count').first();
  if (Number(existingDishes?.count ?? 0) === 0) {
    const theViRows = await knex('the_vi').select('*');
    const theViByCode = new Map<string, number>(
      theViRows.map((row) => [row.ma_code as string, row.ma_the_vi as number]),
    );

    const dishes = await knex('mon')
      .insert([
        {
          ten_viet: 'Bún bò Huế',
          ten_anh: 'Hue Beef Noodle Soup',
          mo_ta_viet: 'Bún nước dùng sả ớt đậm đà kèm thịt bò và giò heo.',
          mo_ta_anh: 'Spicy lemongrass beef noodle soup with tender beef and pork knuckle.',
          nguyen_lieu_viet: 'bún, thịt bò, giò heo, sả, mắm ruốc',
          nguyen_lieu_anh: 'rice noodles, beef, pork knuckle, lemongrass, shrimp paste',
          gia: 45000,
          ma_danh_muc: dmMonChinhId,
          muc_cay: 2,
          che_do_an: null,
          tinh_trang: 'Còn',
          hien_thi: 'Hiện',
        },
        {
          ten_viet: 'Gỏi cuốn tôm thịt',
          ten_anh: 'Fresh Spring Rolls',
          mo_ta_viet: 'Bánh tráng cuốn tôm, thịt luộc, rau sống và bún tươi.',
          mo_ta_anh: 'Fresh rice paper rolls with shrimp, boiled pork, herbs, and vermicelli.',
          nguyen_lieu_viet: 'bánh tráng, tôm, thịt heo, rau sống, bún',
          nguyen_lieu_anh: 'rice paper, shrimp, pork, fresh herbs, vermicelli',
          gia: 30000,
          ma_danh_muc: dmKhaiViId,
          muc_cay: 0,
          che_do_an: null,
          tinh_trang: 'Còn',
          hien_thi: 'Hiện',
        },
        {
          ten_viet: 'Cơm sườn nướng',
          ten_anh: 'Grilled Pork Chop Rice',
          mo_ta_viet: 'Cơm tấm ăn kèm sườn cốt lết nướng mật ong.',
          mo_ta_anh: 'Broken rice served with honey-glazed grilled pork chop.',
          nguyen_lieu_viet: 'gạo tấm, sườn heo, mật ong, đồ chua',
          nguyen_lieu_anh: 'broken rice, pork chop, honey, pickled vegetables',
          gia: 50000,
          ma_danh_muc: dmMonChinhId,
          muc_cay: 0,
          che_do_an: null,
          tinh_trang: 'Hết',
          hien_thi: 'Hiện',
        },
        {
          ten_viet: 'Đậu hũ sốt cà chua chay',
          ten_anh: null, // Cố tình thiếu bản tiếng Anh để test fallback VI (TC-01, N8)
          mo_ta_viet: 'Đậu hũ chiên giòn sốt cà chua đậm vị, phù hợp ăn chay.',
          mo_ta_anh: null,
          nguyen_lieu_viet: 'đậu hũ, cà chua, hành boa rô',
          nguyen_lieu_anh: null,
          gia: 35000,
          ma_danh_muc: dmMonChinhId,
          muc_cay: 0,
          che_do_an: 'Ăn chay',
          tinh_trang: 'Còn',
          hien_thi: 'Hiện',
        },
        {
          ten_viet: 'Trà chanh mật ong',
          ten_anh: 'Honey Lemon Iced Tea',
          mo_ta_viet: 'Trà xanh pha chanh tươi và mật ong mát lạnh.',
          mo_ta_anh: 'Refreshing green tea with fresh lime juice and honey.',
          nguyen_lieu_viet: 'trà xanh, chanh tươi, mật ong',
          nguyen_lieu_anh: 'green tea, fresh lime, honey',
          gia: 20000,
          ma_danh_muc: dmDoUongId,
          muc_cay: 0,
          che_do_an: 'Ăn chay',
          tinh_trang: 'Còn',
          hien_thi: 'Hiện',
        },
        {
          ten_viet: 'Món thử nghiệm (Ẩn)',
          ten_anh: 'Hidden Test Dish',
          mo_ta_viet: 'Món đang ẩn để kiểm thử TC-01 và TC-05.',
          mo_ta_anh: 'Hidden dish for testing TC-01 and TC-05.',
          nguyen_lieu_viet: 'nguyên liệu mẫu',
          nguyen_lieu_anh: 'sample ingredients',
          gia: 40000,
          ma_danh_muc: dmMonChinhId,
          muc_cay: 1,
          che_do_an: null,
          tinh_trang: 'Còn',
          hien_thi: 'Ẩn',
        },
      ])
      .returning('*');

    const tagLinks: Array<{ ma_mon: number; ma_the_vi: number }> = [];
    const addTags = (dishIndex: number, codes: string[]) => {
      const maMon = dishes[dishIndex]?.ma_mon as number | undefined;
      if (!maMon) return;
      for (const code of codes) {
        const maTheVi = theViByCode.get(code);
        if (maTheVi) tagLinks.push({ ma_mon: maMon, ma_the_vi: maTheVi });
      }
    };
    addTags(0, ['Cay', 'Mặn']); // Bún bò Huế
    addTags(1, ['Ngọt', 'Mặn']); // Gỏi cuốn
    addTags(2, ['Ngọt', 'Mặn']); // Cơm sườn
    addTags(3, ['Chua', 'Mặn']); // Đậu hũ sốt cà chua chay
    addTags(4, ['Chua', 'Ngọt']); // Trà chanh mật ong

    if (tagLinks.length > 0) {
      await knex('mon_the_vi').insert(tagLinks).onConflict(['ma_mon', 'ma_the_vi']).ignore();
    }
  }

  // 5. Bàn mẫu (Bàn 01 → Bàn 05, trạng thái Trống)
  const tables = [
    { ten_ban: 'Bàn 01', khu_vuc: 'Khu A' },
    { ten_ban: 'Bàn 02', khu_vuc: 'Khu A' },
    { ten_ban: 'Bàn 03', khu_vuc: 'Khu B' },
    { ten_ban: 'Bàn 04', khu_vuc: 'Khu B' },
    { ten_ban: 'Bàn 05', khu_vuc: 'Khu B' },
  ];
  for (const t of tables) {
    await knex('ban')
      .insert({
        ten_ban: t.ten_ban,
        khu_vuc: t.khu_vuc,
        trang_thai: 'Trống',
        ma_qr: crypto.randomBytes(8).toString('hex'),
        da_co_hoa_don: false,
      })
      .onConflict('ten_ban')
      .ignore();
  }

  // 6. Tài khoản nhận tiền sandbox (E4)
  const existingBank = await knex('tai_khoan_nhan_tien')
    .count<{ count: string }[]>('* as count')
    .first();
  if (Number(existingBank?.count ?? 0) === 0) {
    await knex('tai_khoan_nhan_tien').insert({
      ngan_hang: '970436 - Vietcombank',
      so_tai_khoan: '0123456789',
      ten_chu_tai_khoan: 'QUAN AN SANDBOX',
    });
  }

  // 7. Dữ liệu lịch sử hoá đơn Đã thanh toán mẫu (phục vụ xem biểu đồ Thống kê ngay sau khi seed)
  const existingInvoices = await knex('hoa_don')
    .count<{ count: string }[]>('* as count')
    .first();
  if (Number(existingInvoices?.count ?? 0) === 0) {
    const bank = await knex('tai_khoan_nhan_tien').first();
    const cashier = await knex('tai_khoan_nhan_vien').where('ten_dang_nhap', 'thungan01').first();
    const table1 = await knex('ban').where('ten_ban', 'Bàn 01').first();
    const table2 = await knex('ban').where('ten_ban', 'Bàn 02').first();
    const allDishes = await knex('mon').select('ma_mon', 'ten_viet', 'gia');
    const dishByName = new Map<string, { ma_mon: number; gia: number }>(
      allDishes.map((d) => [String(d.ten_viet), { ma_mon: Number(d.ma_mon), gia: Number(d.gia) }]),
    );

    const bunBo = dishByName.get('Bún bò Huế');
    const goiCuon = dishByName.get('Gỏi cuốn tôm thịt');
    const dauHu = dishByName.get('Đậu hũ sốt cà chua chay');
    const traChanh = dishByName.get('Trà chanh mật ong');

    if (bank && cashier && table1 && table2 && bunBo && goiCuon && dauHu && traChanh) {
      await knex('thiet_bi')
        .insert({ device_token: 'seed-demo-device-01', ngon_ngu: 'vi' })
        .onConflict('device_token')
        .ignore();

      const sampleOrders: Array<{
        daysAgo: number;
        tableId: number;
        method: 'Tiền mặt' | 'Chuyển khoản';
        items: Array<{ dish: { ma_mon: number; gia: number }; qty: number; cancelled?: boolean }>;
      }> = [
        {
          daysAgo: 5,
          tableId: table1.ma_ban,
          method: 'Tiền mặt',
          items: [
            { dish: bunBo, qty: 2 },
            { dish: traChanh, qty: 2 },
          ],
        },
        {
          daysAgo: 4,
          tableId: table2.ma_ban,
          method: 'Chuyển khoản',
          items: [
            { dish: bunBo, qty: 3 },
            { dish: goiCuon, qty: 2 },
            { dish: traChanh, qty: 3 },
          ],
        },
        {
          daysAgo: 3,
          tableId: table1.ma_ban,
          method: 'Chuyển khoản',
          items: [
            { dish: dauHu, qty: 2 },
            { dish: goiCuon, qty: 1 },
            { dish: traChanh, qty: 2 },
          ],
        },
        {
          daysAgo: 2,
          tableId: table2.ma_ban,
          method: 'Tiền mặt',
          items: [
            { dish: bunBo, qty: 4 },
            { dish: goiCuon, qty: 3 },
            { dish: dauHu, qty: 1, cancelled: true }, // Món huỷ không tính doanh thu
          ],
        },
        {
          daysAgo: 1,
          tableId: table1.ma_ban,
          method: 'Chuyển khoản',
          items: [
            { dish: bunBo, qty: 2 },
            { dish: dauHu, qty: 2 },
            { dish: traChanh, qty: 4 },
          ],
        },
        {
          daysAgo: 0,
          tableId: table2.ma_ban,
          method: 'Chuyển khoản',
          items: [
            { dish: bunBo, qty: 3 },
            { dish: goiCuon, qty: 2 },
            { dish: traChanh, qty: 2 },
          ],
        },
      ];

      for (let i = 0; i < sampleOrders.length; i++) {
        const sample = sampleOrders[i];
        const ts = new Date();
        ts.setDate(ts.getDate() - sample.daysAgo);
        ts.setHours(12 + (i % 6), 15, 0, 0);

        const [phien] = await knex('phien')
          .insert({
            ma_ban: sample.tableId,
            ma_truy_cap: null,
            trang_thai: 'Đã đóng',
            thoi_gian_mo: new Date(ts.getTime() - 45 * 60 * 1000),
            thoi_gian_dong: ts,
          })
          .returning('*');

        const [don] = await knex('don')
          .insert({
            ma_phien: phien.ma_phien,
            ma_yeu_cau: `SEED-REQ-${i + 1}`,
            device_token: 'seed-demo-device-01',
            thoi_gian_gui: new Date(ts.getTime() - 40 * 60 * 1000),
          })
          .returning('*');

        let tongTien = 0;
        for (const item of sample.items) {
          if (!item.cancelled) {
            tongTien += item.qty * item.dish.gia;
          }
          await knex('mon_trong_don').insert({
            ma_don: don.ma_don,
            ma_mon: item.dish.ma_mon,
            so_luong: item.qty,
            don_gia_luc_dat: item.dish.gia,
            trang_thai: item.cancelled ? 'Huỷ' : 'Xong',
            ly_do_huy: item.cancelled ? 'Khách đổi ý' : null,
            thoi_gian_huy: item.cancelled ? ts : null,
            thoi_gian_doi_trang_thai: ts,
          });
        }

        await knex('hoa_don').insert({
          ma_phien: phien.ma_phien,
          ma_tai_khoan_nhan_tien: bank.ma_tai_khoan,
          tong_tien: tongTien,
          hinh_thuc_khach_chon: sample.method,
          hinh_thuc_tt: sample.method,
          trang_thai: 'Đã thanh toán',
          thoi_gian: new Date(ts.getTime() - 5 * 60 * 1000),
          nguoi_xac_nhan: cashier.ma_tai_khoan,
          thoi_gian_xac_nhan: ts,
          da_bao_da_chuyen_khoan: sample.method === 'Chuyển khoản',
          thoi_gian_bao_chuyen_khoan: sample.method === 'Chuyển khoản' ? ts : null,
          snapshot_ngan_hang: bank.ngan_hang,
          snapshot_so_tai_khoan: bank.so_tai_khoan,
          snapshot_ten_chu: bank.ten_chu_tai_khoan,
        });
      }

      await knex('ban')
        .whereIn('ma_ban', [table1.ma_ban, table2.ma_ban])
        .update({ da_co_hoa_don: true });
    }
  }
}
