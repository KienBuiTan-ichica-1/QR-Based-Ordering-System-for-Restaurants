import path from 'node:path';
import { createRequire } from 'node:module';
import {
  PrismaClient,
  HienThiMon,
  TinhTrangMon,
  TrangThaiBan,
  TrangThaiTk,
  VaiTroNv,
} from '../../server/src/generated/prisma/client';

const serverRequire = createRequire(path.resolve(__dirname, '../../server/package.json'));
const dotenv = serverRequire('dotenv') as typeof import('dotenv');
const bcrypt = serverRequire('bcryptjs') as typeof import('bcryptjs');
const { PrismaPg } = serverRequire('@prisma/adapter-pg') as typeof import('@prisma/adapter-pg');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Bắt đầu nạp dữ liệu mẫu (Prisma seed)...');

  // 1. 4 thẻ vị cố định (THE_VI)
  const theViData = [
    { ma_code: 'Cay', nhan_viet: 'Cay', nhan_anh: 'Spicy' },
    { ma_code: 'Ngọt', nhan_viet: 'Ngọt', nhan_anh: 'Sweet' },
    { ma_code: 'Chua', nhan_viet: 'Chua', nhan_anh: 'Sour' },
    { ma_code: 'Mặn', nhan_viet: 'Mặn', nhan_anh: 'Salty' },
  ];

  const theViMap = new Map<string, number>();
  for (const tv of theViData) {
    const record = await prisma.theVi.upsert({
      where: { ma_code: tv.ma_code },
      update: { nhan_viet: tv.nhan_viet, nhan_anh: tv.nhan_anh },
      create: tv,
    });
    theViMap.set(record.ma_code, record.ma_the_vi);
  }
  console.log(`Đã nạp ${theViMap.size} thẻ vị.`);

  // 2. 2 danh mục (DANH_MUC): Món chính (Main Dishes), Đồ uống (Beverages)
  const danhMucData = [
    { ten_viet: 'Món chính', ten_anh: 'Main Dishes' },
    { ten_viet: 'Đồ uống', ten_anh: 'Beverages' },
  ];

  const danhMucMap = new Map<string, number>();
  for (const dm of danhMucData) {
    const existing = await prisma.danhMuc.findFirst({
      where: { ten_viet: dm.ten_viet },
    });
    const record = existing
      ? await prisma.danhMuc.update({
          where: { ma_danh_muc: existing.ma_danh_muc },
          data: { ten_anh: dm.ten_anh },
        })
      : await prisma.danhMuc.create({ data: dm });
    danhMucMap.set(record.ten_viet, record.ma_danh_muc);
  }
  console.log(`Đã nạp ${danhMucMap.size} danh mục.`);

  // 3. Thực đơn chuẩn theo Mục 2.3 KiemThu.md
  const monChinhId = danhMucMap.get('Món chính')!;
  const doUongId = danhMucMap.get('Đồ uống')!;

  const monData = [
    {
      ten_viet: 'Bún bò Huế',
      ten_anh: 'Hue Beef Noodle Soup',
      mo_ta_viet: 'Bún bò Huế đậm đà hương vị sả ớt, chả cua và thịt bò nạm.',
      mo_ta_anh: 'Rich and spicy Hue-style beef noodle soup with lemongrass and crab cake.',
      nguyen_lieu_viet: 'Bún, thịt bò, giò heo, sả, ớt, mắm ruốc',
      nguyen_lieu_anh: 'Rice vermicelli, beef, pork knuckle, lemongrass, chili, shrimp paste',
      hinh_anh: '/uploads/bun-bo-hue.jpg',
      gia: 45000,
      ma_danh_muc: monChinhId,
      muc_cay: 2,
      che_do_an: null,
      tinh_trang: TinhTrangMon.CON,
      hien_thi: HienThiMon.HIEN,
      the_vi: ['Cay', 'Mặn'],
    },
    {
      ten_viet: 'Gỏi cuốn',
      ten_anh: 'Fresh Spring Rolls',
      mo_ta_viet: 'Gỏi cuốn tôm thịt tươi mát ăn kèm tương đậu phộng.',
      mo_ta_anh: 'Fresh rice paper rolls with shrimp, pork, herbs, and peanut dipping sauce.',
      nguyen_lieu_viet: 'Bánh tráng, tôm, thịt ba chỉ, rau sống, bún tươi, đậu phộng',
      nguyen_lieu_anh: 'Rice paper, shrimp, pork belly, fresh herbs, vermicelli, peanuts',
      hinh_anh: '/uploads/goi-cuon.jpg',
      gia: 30000,
      ma_danh_muc: monChinhId,
      muc_cay: 0,
      che_do_an: null,
      tinh_trang: TinhTrangMon.CON,
      hien_thi: HienThiMon.HIEN,
      the_vi: ['Ngọt', 'Chua'],
    },
    {
      ten_viet: 'Cơm sườn',
      ten_anh: 'Grilled Pork Chop Rice',
      mo_ta_viet: 'Cơm tấm sườn nướng mật ong ăn kèm đồ chua và nước mắm.',
      mo_ta_anh: 'Broken rice with honey-grilled pork chop, pickled vegetables, and fish sauce.',
      nguyen_lieu_viet: 'Gạo tấm, sườn heo, mật ong, đồ chua, hành lá',
      nguyen_lieu_anh: 'Broken rice, pork chop, honey, pickled veggies, scallion',
      hinh_anh: '/uploads/com-suon.jpg',
      gia: 50000,
      ma_danh_muc: monChinhId,
      muc_cay: 0,
      che_do_an: null,
      tinh_trang: TinhTrangMon.HET,
      hien_thi: HienThiMon.HIEN,
      the_vi: ['Mặn', 'Ngọt'],
    },
    {
      ten_viet: 'Món đặc biệt mùa lễ',
      ten_anh: 'Seasonal Special Dish',
      mo_ta_viet: 'Món dùng để kiểm thử trạng thái Ẩn (không hiển thị trên thực đơn khách).',
      mo_ta_anh: 'Hidden dish for testing visibility filter.',
      nguyen_lieu_viet: 'Thịt bò, tiêu đen, rau củ',
      nguyen_lieu_anh: 'Beef, black pepper, vegetables',
      hinh_anh: null,
      gia: 60000,
      ma_danh_muc: monChinhId,
      muc_cay: 1,
      che_do_an: null,
      tinh_trang: TinhTrangMon.CON,
      hien_thi: HienThiMon.AN,
      the_vi: ['Mặn'],
    },
    {
      // Cố ý thiếu bản tiếng Anh (ten_anh, mo_ta_anh, nguyen_lieu_anh = null) để test fallback tiếng Việt & AI
      ten_viet: 'Đậu hũ sốt nấm chay',
      ten_anh: null,
      mo_ta_viet: 'Đậu hũ non chiên giòn sốt nấm đông cô thanh đạm, phù hợp người ăn chay.',
      mo_ta_anh: null,
      nguyen_lieu_viet: 'Đậu hũ non, nấm đông cô, cải thìa, nước tương',
      nguyen_lieu_anh: null,
      hinh_anh: '/uploads/dau-hu-sot-nam.jpg',
      gia: 40000,
      ma_danh_muc: monChinhId,
      muc_cay: 0,
      che_do_an: 'Ăn chay',
      tinh_trang: TinhTrangMon.CON,
      hien_thi: HienThiMon.HIEN,
      the_vi: ['Ngọt', 'Mặn'],
    },
    {
      ten_viet: 'Trà đào cam sả',
      ten_anh: 'Peach Orange Lemongrass Tea',
      mo_ta_viet: 'Trà đen ủ lạnh kết hợp đào ngâm, cam vàng và hương sả thanh mát.',
      mo_ta_anh: 'Iced black tea infused with peach slices, fresh orange, and lemongrass.',
      nguyen_lieu_viet: 'Trà đen, đào ngâm, cam vàng, sả tươi',
      nguyen_lieu_anh: 'Black tea, peach, orange, lemongrass',
      hinh_anh: '/uploads/tra-dao-cam-sa.jpg',
      gia: 25000,
      ma_danh_muc: doUongId,
      muc_cay: 0,
      che_do_an: 'Ăn chay',
      tinh_trang: TinhTrangMon.CON,
      hien_thi: HienThiMon.HIEN,
      the_vi: ['Ngọt', 'Chua'],
    },
  ];

  for (const item of monData) {
    const { the_vi, ...monFields } = item;
    const existing = await prisma.mon.findFirst({
      where: { ten_viet: monFields.ten_viet },
    });

    const monRecord = existing
      ? await prisma.mon.update({
          where: { ma_mon: existing.ma_mon },
          data: monFields,
        })
      : await prisma.mon.create({ data: monFields });

    for (const code of the_vi) {
      const ma_the_vi = theViMap.get(code);
      if (ma_the_vi) {
        await prisma.monTheVi.upsert({
          where: {
            ma_mon_ma_the_vi: {
              ma_mon: monRecord.ma_mon,
              ma_the_vi,
            },
          },
          update: {},
          create: {
            ma_mon: monRecord.ma_mon,
            ma_the_vi,
          },
        });
      }
    }
  }
  console.log(`Đã nạp ${monData.length} món ăn và liên kết thẻ vị.`);

  // 4. Các bàn từ Bàn 01 đến Bàn 05 ở trạng thái Trống (đảm bảo có Bàn 05)
  const banData = [
    { ten_ban: 'Bàn 01', khu_vuc: 'Khu A', ma_qr: '/menu?ban=1' },
    { ten_ban: 'Bàn 02', khu_vuc: 'Khu A', ma_qr: '/menu?ban=2' },
    { ten_ban: 'Bàn 03', khu_vuc: 'Khu A', ma_qr: '/menu?ban=3' },
    { ten_ban: 'Bàn 04', khu_vuc: 'Khu B', ma_qr: '/menu?ban=4' },
    { ten_ban: 'Bàn 05', khu_vuc: 'Khu B', ma_qr: '/menu?ban=5' },
  ];

  for (const ban of banData) {
    await prisma.ban.upsert({
      where: { ten_ban: ban.ten_ban },
      update: {
        khu_vuc: ban.khu_vuc,
        trang_thai: TrangThaiBan.TRONG,
        ma_qr: ban.ma_qr,
        da_co_hoa_don: false,
      },
      create: {
        ten_ban: ban.ten_ban,
        khu_vuc: ban.khu_vuc,
        trang_thai: TrangThaiBan.TRONG,
        ma_qr: ban.ma_qr,
        da_co_hoa_don: false,
      },
    });
  }
  console.log(`Đã nạp ${banData.length} bàn (Bàn 01 - Bàn 05, trạng thái Trống).`);

  // 5. 3 tài khoản nhân viên mẫu mật khẩu băm bcrypt là '12345678'
  const matKhauBam = await bcrypt.hash('12345678', 10);
  const nhanVienData = [
    {
      ten_dang_nhap: 'bep01',
      ho_ten: 'Nhân viên Bếp 01',
      vai_tro: VaiTroNv.BEP,
    },
    {
      ten_dang_nhap: 'thungan01',
      ho_ten: 'Thu ngân 01',
      vai_tro: VaiTroNv.THU_NGAN,
    },
    {
      ten_dang_nhap: 'quanly01',
      ho_ten: 'Quản lý 01',
      vai_tro: VaiTroNv.QUAN_LY,
    },
  ];

  for (const nv of nhanVienData) {
    await prisma.taiKhoanNhanVien.upsert({
      where: { ten_dang_nhap: nv.ten_dang_nhap },
      update: {
        mat_khau_bam: matKhauBam,
        ho_ten: nv.ho_ten,
        vai_tro: nv.vai_tro,
        trang_thai: TrangThaiTk.MO,
        so_lan_sai_mat_khau: 0,
        can_doi_mat_khau: false,
        khoa_den: null,
      },
      create: {
        ten_dang_nhap: nv.ten_dang_nhap,
        mat_khau_bam: matKhauBam,
        ho_ten: nv.ho_ten,
        vai_tro: nv.vai_tro,
        trang_thai: TrangThaiTk.MO,
        so_lan_sai_mat_khau: 0,
        can_doi_mat_khau: false,
        khoa_den: null,
      },
    });
  }
  console.log(`Đã nạp ${nhanVienData.length} tài khoản nhân viên mẫu.`);

  // 6. 1 tài khoản nhận tiền sandbox (MBBank - 0123456789) để test QR VietQR
  const existingBank = await prisma.taiKhoanNhanTien.findFirst({
    where: { so_tai_khoan: '0123456789' },
  });
  if (existingBank) {
    await prisma.taiKhoanNhanTien.update({
      where: { ma_tai_khoan: existingBank.ma_tai_khoan },
      data: {
        ngan_hang: 'MBBank',
        ten_chu_tai_khoan: 'NHA HANG QR ORDER SANDBOX',
      },
    });
  } else {
    await prisma.taiKhoanNhanTien.create({
      data: {
        ngan_hang: 'MBBank',
        so_tai_khoan: '0123456789',
        ten_chu_tai_khoan: 'NHA HANG QR ORDER SANDBOX',
      },
    });
  }
  console.log('Đã nạp tài khoản nhận tiền sandbox (MBBank - 0123456789).');

  console.log('Hoàn tất nạp dữ liệu mẫu!');
}

main()
  .catch((err) => {
    console.error('Lỗi khi nạp dữ liệu mẫu:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
