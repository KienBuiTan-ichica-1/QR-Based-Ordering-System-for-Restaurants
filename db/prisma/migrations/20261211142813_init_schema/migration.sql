-- CreateEnum
CREATE TYPE "trang_thai_ban" AS ENUM ('Trống', 'Đang phục vụ', 'Chờ thanh toán', 'Ngừng sử dụng');

-- CreateEnum
CREATE TYPE "trang_thai_phien" AS ENUM ('Đang phục vụ', 'Đã chốt', 'Đã đóng');

-- CreateEnum
CREATE TYPE "trang_thai_mon_trong_don" AS ENUM ('Chờ', 'Đang làm', 'Xong', 'Huỷ');

-- CreateEnum
CREATE TYPE "tinh_trang_mon" AS ENUM ('Còn', 'Hết');

-- CreateEnum
CREATE TYPE "hien_thi_mon" AS ENUM ('Hiện', 'Ẩn');

-- CreateEnum
CREATE TYPE "hinh_thuc_tt" AS ENUM ('Tiền mặt', 'Chuyển khoản');

-- CreateEnum
CREATE TYPE "trang_thai_hoa_don" AS ENUM ('Chờ thanh toán', 'Đã thanh toán', 'Đã huỷ');

-- CreateEnum
CREATE TYPE "vai_tro_nv" AS ENUM ('bếp', 'thu ngân', 'quản lý');

-- CreateEnum
CREATE TYPE "trang_thai_tk" AS ENUM ('Mở', 'Khoá');

-- CreateTable
CREATE TABLE "ban" (
    "ma_ban" SERIAL NOT NULL,
    "ten_ban" VARCHAR(50) NOT NULL,
    "khu_vuc" VARCHAR(50) NOT NULL,
    "trang_thai" "trang_thai_ban" NOT NULL DEFAULT 'Trống',
    "ma_qr" VARCHAR(255),
    "da_co_hoa_don" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ban_pkey" PRIMARY KEY ("ma_ban")
);

-- CreateTable
CREATE TABLE "phien" (
    "ma_phien" SERIAL NOT NULL,
    "ma_ban" INTEGER NOT NULL,
    "ma_truy_cap" CHAR(6),
    "trang_thai" "trang_thai_phien" NOT NULL DEFAULT 'Đang phục vụ',
    "thoi_gian_mo" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "thoi_gian_dong" TIMESTAMP,

    CONSTRAINT "phien_pkey" PRIMARY KEY ("ma_phien")
);

-- CreateTable
CREATE TABLE "don" (
    "ma_don" SERIAL NOT NULL,
    "ma_phien" INTEGER NOT NULL,
    "ma_yeu_cau" VARCHAR(100) NOT NULL,
    "device_token" VARCHAR(100) NOT NULL,
    "thoi_gian_gui" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "don_pkey" PRIMARY KEY ("ma_don")
);

-- CreateTable
CREATE TABLE "mon_trong_don" (
    "ma_mtd" SERIAL NOT NULL,
    "ma_don" INTEGER NOT NULL,
    "ma_mon" INTEGER NOT NULL,
    "so_luong" INTEGER NOT NULL,
    "don_gia_luc_dat" DECIMAL(15,0) NOT NULL,
    "ghi_chu" VARCHAR(200),
    "trang_thai" "trang_thai_mon_trong_don" NOT NULL DEFAULT 'Chờ',
    "nguoi_huy" INTEGER,
    "ly_do_huy" VARCHAR(255),
    "thoi_gian_huy" TIMESTAMP,
    "thoi_gian_doi_trang_thai" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mon_trong_don_pkey" PRIMARY KEY ("ma_mtd")
);

-- CreateTable
CREATE TABLE "mon" (
    "ma_mon" SERIAL NOT NULL,
    "ten_viet" VARCHAR(150) NOT NULL,
    "ten_anh" VARCHAR(150),
    "mo_ta_viet" TEXT,
    "mo_ta_anh" TEXT,
    "nguyen_lieu_viet" VARCHAR(255),
    "nguyen_lieu_anh" VARCHAR(255),
    "hinh_anh" VARCHAR(255),
    "gia" DECIMAL(15,0) NOT NULL,
    "ma_danh_muc" INTEGER NOT NULL,
    "muc_cay" SMALLINT NOT NULL DEFAULT 0,
    "che_do_an" VARCHAR(50),
    "tinh_trang" "tinh_trang_mon" NOT NULL DEFAULT 'Còn',
    "hien_thi" "hien_thi_mon" NOT NULL DEFAULT 'Hiện',

    CONSTRAINT "mon_pkey" PRIMARY KEY ("ma_mon")
);

-- CreateTable
CREATE TABLE "the_vi" (
    "ma_the_vi" SERIAL NOT NULL,
    "ma_code" VARCHAR(20) NOT NULL,
    "nhan_viet" VARCHAR(50) NOT NULL,
    "nhan_anh" VARCHAR(50) NOT NULL,

    CONSTRAINT "the_vi_pkey" PRIMARY KEY ("ma_the_vi")
);

-- CreateTable
CREATE TABLE "mon_the_vi" (
    "ma_mon" INTEGER NOT NULL,
    "ma_the_vi" INTEGER NOT NULL,

    CONSTRAINT "mon_the_vi_pkey" PRIMARY KEY ("ma_mon","ma_the_vi")
);

-- CreateTable
CREATE TABLE "danh_muc" (
    "ma_danh_muc" SERIAL NOT NULL,
    "ten_viet" VARCHAR(100) NOT NULL,
    "ten_anh" VARCHAR(100),

    CONSTRAINT "danh_muc_pkey" PRIMARY KEY ("ma_danh_muc")
);

-- CreateTable
CREATE TABLE "hoa_don" (
    "ma_hoa_don" SERIAL NOT NULL,
    "ma_phien" INTEGER NOT NULL,
    "ma_tai_khoan_nhan_tien" INTEGER,
    "tong_tien" DECIMAL(15,0) NOT NULL,
    "hinh_thuc_khach_chon" "hinh_thuc_tt",
    "hinh_thuc_tt" "hinh_thuc_tt",
    "trang_thai" "trang_thai_hoa_don" NOT NULL DEFAULT 'Chờ thanh toán',
    "thoi_gian" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nguoi_xac_nhan" INTEGER,
    "da_bao_da_chuyen_khoan" BOOLEAN NOT NULL DEFAULT false,
    "thoi_gian_bao_chuyen_khoan" TIMESTAMP,
    "thoi_gian_xac_nhan" TIMESTAMP,
    "snapshot_ngan_hang" VARCHAR(100),
    "snapshot_so_tai_khoan" VARCHAR(50),
    "snapshot_ten_chu" VARCHAR(100),

    CONSTRAINT "hoa_don_pkey" PRIMARY KEY ("ma_hoa_don")
);

-- CreateTable
CREATE TABLE "tai_khoan_nhan_vien" (
    "ma_tai_khoan" SERIAL NOT NULL,
    "ten_dang_nhap" VARCHAR(50) NOT NULL,
    "mat_khau_bam" VARCHAR(255) NOT NULL,
    "ho_ten" VARCHAR(100) NOT NULL,
    "vai_tro" "vai_tro_nv" NOT NULL,
    "trang_thai" "trang_thai_tk" NOT NULL DEFAULT 'Mở',
    "so_lan_sai_mat_khau" INTEGER NOT NULL DEFAULT 0,
    "can_doi_mat_khau" BOOLEAN NOT NULL DEFAULT false,
    "khoa_den" TIMESTAMP,

    CONSTRAINT "tai_khoan_nhan_vien_pkey" PRIMARY KEY ("ma_tai_khoan")
);

-- CreateTable
CREATE TABLE "phien_dang_nhap" (
    "ma_session" VARCHAR(64) NOT NULL,
    "ma_tai_khoan" INTEGER NOT NULL,
    "thoi_gian_dang_nhap" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "thoi_gian_cuoi_thao_tac" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "thoi_gian_het_han" TIMESTAMP NOT NULL,

    CONSTRAINT "phien_dang_nhap_pkey" PRIMARY KEY ("ma_session")
);

-- CreateTable
CREATE TABLE "tai_khoan_nhan_tien" (
    "ma_tai_khoan" SERIAL NOT NULL,
    "ngan_hang" VARCHAR(100) NOT NULL,
    "so_tai_khoan" VARCHAR(50) NOT NULL,
    "ten_chu_tai_khoan" VARCHAR(100) NOT NULL,

    CONSTRAINT "tai_khoan_nhan_tien_pkey" PRIMARY KEY ("ma_tai_khoan")
);

-- CreateTable
CREATE TABLE "thiet_bi" (
    "device_token" VARCHAR(100) NOT NULL,
    "ngon_ngu" VARCHAR(2) NOT NULL DEFAULT 'vi',
    "so_lan_sai_ma" INTEGER NOT NULL DEFAULT 0,
    "khoa_den" TIMESTAMP,
    "tao_luc" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "thiet_bi_pkey" PRIMARY KEY ("device_token")
);

-- CreateTable
CREATE TABLE "phien_token" (
    "ma_token" SERIAL NOT NULL,
    "device_token" VARCHAR(100) NOT NULL,
    "ma_phien" INTEGER NOT NULL,
    "thoi_gian_cap" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "phien_token_pkey" PRIMARY KEY ("ma_token")
);

-- CreateTable
CREATE TABLE "luot_hoi_ai" (
    "ma_luot" SERIAL NOT NULL,
    "device_token" VARCHAR(100) NOT NULL,
    "thoi_gian" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "luot_hoi_ai_pkey" PRIMARY KEY ("ma_luot")
);

-- CreateIndex
CREATE UNIQUE INDEX "ban_ten_ban_key" ON "ban"("ten_ban");

-- CreateIndex
CREATE UNIQUE INDEX "phien_ma_truy_cap_key" ON "phien"("ma_truy_cap");

-- CreateIndex
CREATE INDEX "idx_don_device_time" ON "don"("device_token", "thoi_gian_gui");

-- CreateIndex
CREATE UNIQUE INDEX "don_ma_phien_ma_yeu_cau_key" ON "don"("ma_phien", "ma_yeu_cau");

-- CreateIndex
CREATE INDEX "idx_mon_trong_don_mon" ON "mon_trong_don"("ma_mon");

-- CreateIndex
CREATE UNIQUE INDEX "the_vi_ma_code_key" ON "the_vi"("ma_code");

-- CreateIndex
CREATE UNIQUE INDEX "tai_khoan_nhan_vien_ten_dang_nhap_key" ON "tai_khoan_nhan_vien"("ten_dang_nhap");

-- CreateIndex
CREATE INDEX "idx_phien_dang_nhap_tai_khoan" ON "phien_dang_nhap"("ma_tai_khoan");

-- CreateIndex
CREATE INDEX "idx_luot_hoi_ai_device_time" ON "luot_hoi_ai"("device_token", "thoi_gian");

-- AddForeignKey
ALTER TABLE "phien" ADD CONSTRAINT "phien_ma_ban_fkey" FOREIGN KEY ("ma_ban") REFERENCES "ban"("ma_ban") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "don" ADD CONSTRAINT "don_ma_phien_fkey" FOREIGN KEY ("ma_phien") REFERENCES "phien"("ma_phien") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "don" ADD CONSTRAINT "don_device_token_fkey" FOREIGN KEY ("device_token") REFERENCES "thiet_bi"("device_token") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon_trong_don" ADD CONSTRAINT "mon_trong_don_ma_don_fkey" FOREIGN KEY ("ma_don") REFERENCES "don"("ma_don") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon_trong_don" ADD CONSTRAINT "mon_trong_don_ma_mon_fkey" FOREIGN KEY ("ma_mon") REFERENCES "mon"("ma_mon") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon_trong_don" ADD CONSTRAINT "mon_trong_don_nguoi_huy_fkey" FOREIGN KEY ("nguoi_huy") REFERENCES "tai_khoan_nhan_vien"("ma_tai_khoan") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon" ADD CONSTRAINT "mon_ma_danh_muc_fkey" FOREIGN KEY ("ma_danh_muc") REFERENCES "danh_muc"("ma_danh_muc") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon_the_vi" ADD CONSTRAINT "mon_the_vi_ma_mon_fkey" FOREIGN KEY ("ma_mon") REFERENCES "mon"("ma_mon") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mon_the_vi" ADD CONSTRAINT "mon_the_vi_ma_the_vi_fkey" FOREIGN KEY ("ma_the_vi") REFERENCES "the_vi"("ma_the_vi") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hoa_don" ADD CONSTRAINT "hoa_don_ma_phien_fkey" FOREIGN KEY ("ma_phien") REFERENCES "phien"("ma_phien") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hoa_don" ADD CONSTRAINT "hoa_don_ma_tai_khoan_nhan_tien_fkey" FOREIGN KEY ("ma_tai_khoan_nhan_tien") REFERENCES "tai_khoan_nhan_tien"("ma_tai_khoan") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hoa_don" ADD CONSTRAINT "hoa_don_nguoi_xac_nhan_fkey" FOREIGN KEY ("nguoi_xac_nhan") REFERENCES "tai_khoan_nhan_vien"("ma_tai_khoan") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phien_dang_nhap" ADD CONSTRAINT "phien_dang_nhap_ma_tai_khoan_fkey" FOREIGN KEY ("ma_tai_khoan") REFERENCES "tai_khoan_nhan_vien"("ma_tai_khoan") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phien_token" ADD CONSTRAINT "phien_token_device_token_fkey" FOREIGN KEY ("device_token") REFERENCES "thiet_bi"("device_token") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phien_token" ADD CONSTRAINT "phien_token_ma_phien_fkey" FOREIGN KEY ("ma_phien") REFERENCES "phien"("ma_phien") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "luot_hoi_ai" ADD CONSTRAINT "luot_hoi_ai_device_token_fkey" FOREIGN KEY ("device_token") REFERENCES "thiet_bi"("device_token") ON DELETE CASCADE ON UPDATE CASCADE;


-- ============================================================================
-- Partial Unique Indexes (PA3 mục 4.2.2, 4.2.8, 4.2.13)
-- ============================================================================

-- Mỗi ma_ban trong PHIEN chỉ có tối đa 1 phiên chưa đóng (A3)
CREATE UNIQUE INDEX "uq_phien_ban_chua_dong"
ON "phien"("ma_ban")
WHERE "trang_thai" <> 'Đã đóng';

-- Mỗi ma_phien trong HOA_DON chỉ có tối đa 1 hoá đơn Chờ thanh toán (D8)
CREATE UNIQUE INDEX "uq_hoa_don_cho_tt"
ON "hoa_don"("ma_phien")
WHERE "trang_thai" = 'Chờ thanh toán';

-- Mỗi cặp (device_token, ma_phien) trong PHIEN_TOKEN chỉ có tối đa 1 dòng còn hiệu lực (A7)
CREATE UNIQUE INDEX "uq_phien_token_hieu_luc"
ON "phien_token"("device_token", "ma_phien")
WHERE "con_hieu_luc" = TRUE;

-- ============================================================================
-- CHECK Constraints (PA3 mục 4.2.4, 4.2.5, 4.2.8, 4.2.12)
-- ============================================================================

ALTER TABLE "mon_trong_don"
    ADD CONSTRAINT "chk_mon_trong_don_so_luong" CHECK ("so_luong" > 0),
    ADD CONSTRAINT "chk_mon_trong_don_don_gia_luc_dat" CHECK ("don_gia_luc_dat" >= 0);

ALTER TABLE "mon"
    ADD CONSTRAINT "chk_mon_gia" CHECK ("gia" > 0),
    ADD CONSTRAINT "chk_mon_muc_cay" CHECK ("muc_cay" BETWEEN 0 AND 3);

ALTER TABLE "hoa_don"
    ADD CONSTRAINT "chk_hoa_don_tong_tien" CHECK ("tong_tien" >= 0);

ALTER TABLE "thiet_bi"
    ADD CONSTRAINT "chk_thiet_bi_ngon_ngu" CHECK ("ngon_ngu" IN ('vi', 'en'));
