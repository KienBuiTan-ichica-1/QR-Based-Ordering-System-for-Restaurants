# API phía khách — chi tiết cho phần Người B

Hợp đồng chính thức là **PA3 (ThietKe.md) mục 6** trên nhánh `main`. Tài liệu này không thay PA3,
chỉ ghi thêm những gì PA3 chưa nói rõ:

- **Phần A** (mục 2–4): đúng dữ liệu server của Người B gửi và nhận, đã có test.
- **Phần B** (mục 5–6): những gì giao diện khách đang chờ từ API của Người A, và **4 đề xuất bổ sung PA3** (mục 7).

---

## 1. Quy ước chung (PA3 6.1)

- Tên trường **snake_case** giống tên cột CSDL: `ma_mon`, `don_gia_luc_dat`.
- Giá trị enum **có dấu** giống CSDL: `'Còn'`, `'Đang làm'`, `'Chờ thanh toán'`, `'Ngọt'`.
- Lỗi luôn có dạng `{ "code": "MA_LOI", "message": "...", "details": { ... } }` (`AppError` của khung chung).
  Trường riêng của từng lỗi **nằm trong `details`**, vd `{ "code": "SAI_MA", "message": "...", "details": { "so_lan_con_lai": 4 } }`.
- Tham số `ban` (query hoặc body) là **chuỗi `ma_qr`** trên đường dẫn QR `/ban/{ma_qr}`. Server phần B nhận cả `ma_qr` lẫn số `ma_ban`.
- Ngôn ngữ: tham số `lang` = `vi` | `en`. Không gửi `lang` thì server dùng ngôn ngữ đã lưu của thiết bị (`THIET_BI.ngon_ngu`), mặc định `vi`.
- Thiết bị nhận diện bằng cookie `device_token` (HttpOnly, SameSite=Lax, `Secure` khi production). Lần đầu gọi API là được cấp.
- Mọi yêu cầu ghi (POST/PUT/PATCH/DELETE) của phần B phải có header `Origin` trùng `CLIENT_URL`, nếu không → `403 SAI_NGUON`.

**Ở giao diện:** code màn hình dùng camelCase và mã không dấu (`maMon`, `'DangLam'`). Chỉ có
`client/src/khach/api/doi-du-lieu.ts` đổi qua lại, nên server không cần biết cách đặt tên của giao diện.

---

## 2. Thực đơn, ngôn ngữ (B-02) — đã làm

### `GET /api/menu?ban=a1b2c3d4e5f60718&lang=en`

Cả hai tham số đều không bắt buộc. Có `ban` thì server kiểm tra bàn: không có hoặc đang
`Ngừng sử dụng` → `404 BAN_KHONG_HOP_LE` (QR hỏng, QR bàn đã bỏ).

```json
{
  "danh_muc": [{ "ma_danh_muc": 1, "ten": "Main dishes" }],
  "mon": [
    {
      "ma_mon": 101, "ten": "Rare beef pho",
      "mo_ta": "Bone broth simmered for 12 hours",
      "nguyen_lieu": "Rice noodles, rare beef, onion, herbs",
      "hinh_anh": null, "gia": 55000, "ma_danh_muc": 1,
      "the_vi": ["Mặn"], "muc_cay": 0, "che_do_an": null, "tinh_trang": "Còn"
    }
  ]
}
```

- Món `Ẩn` không được gửi. Món `Hết` vẫn gửi để khách thấy (giao diện làm mờ).
- Thiếu bản tiếng Anh thì trả tiếng Việt (B8).

### `PUT /api/thiet-bi/ngon-ngu`  body `{ "ngon_ngu": "en" }` → `204`

Lưu vào cột `thiet_bi.ngon_ngu`. Sai giá trị → `400 VALIDATION_ERROR` (lỗi zod của khung chung, `details.issues`).

---

## 3. AI (B-08) — đã làm

Giới hạn (F9):

| Giới hạn | Cách đếm |
|---|---|
| 20 lượt / thiết bị / **24 giờ gần nhất** | Bảng `LUOT_HOI_AI`: mỗi lượt một dòng, đếm dòng trong 24 giờ. Dòng cũ hơn 24 giờ được xoá mỗi giờ. |
| 60 lượt / IP / 24 giờ | Đếm trong bộ nhớ server, chặn việc xoá cookie để lấy lượt mới. |
| 10 yêu cầu AI / phút / IP | `429 GUI_QUA_NHANH` (chống bấm liên tục) |

Gợi ý và hỏi đáp **dùng chung** 20 lượt. Câu hỏi dị ứng và yêu cầu chưa chọn tiêu chí **không** trừ lượt.

### `POST /api/ai/goi-y`

```json
{ "khau_vi": ["Ngọt", "Chua"], "che_do_an": "Ăn chay", "ngan_sach": 60000, "ghi_chu": "ít dầu", "lang": "vi" }
```

- `khau_vi`: tối đa 4, trong `Cay | Ngọt | Chua | Mặn`.
- `ngan_sach`: **giá tối đa của mỗi món** (PA2 F1), số nguyên dương.
- `ghi_chu`: tối đa 200 ký tự.
- Không có tiêu chí nào → `400 CHUA_CHON_TIEU_CHI` (U006 2a).

Trả về `200`:

```json
{
  "goi_y": [{ "ma_mon": 301, "ly_do": "Vị chua ngọt, mát" }],
  "du_phong": false,
  "so_luot_con_lai": 19,
  "luu_y_di_ung": "Nội dung từ AI không thay thế thông tin dị ứng. ..."
}
```

- Server **lọc lại** kết quả của AI: bỏ món không có, món Hết/Ẩn, sai chế độ ăn, vượt ngân sách. Tối đa 5 món.
- AI lỗi hoặc quá 10 giây → `du_phong: true`, gợi ý theo thẻ vị: `ly_do` rỗng, có thêm `the_vi_trung: ["Ngọt"]`.
- **Hết lượt** → `429 HET_LUOT_AI`, `details` **vẫn có** `goi_y` (gợi ý cơ bản, không gọi AI), `du_phong: true`, `so_luot_con_lai: 0`, `luu_y_di_ung` (U006 1a).

### `POST /api/ai/hoi-dap`

```json
{ "ma_mon": 102, "cau_hoi": "Món này cay không?", "lang": "vi" }
```

- Hỏi về **một món** (PA2 F5). AI chỉ nhận dữ liệu của món đó; câu hỏi ngoài lề thì AI từ chối lịch sự.
- `cau_hoi`: 1–300 ký tự. Món không có hoặc `Ẩn` → `404 KHONG_TIM_THAY_MON`.

Trả về `200`: `{ "tra_loi": "...", "loai": "ai", "so_luot_con_lai": 18, "luu_y_di_ung": "..." }`

| `loai` | Khi nào | Trừ lượt |
|---|---|---|
| `ai` | AI trả lời bình thường | Có |
| `di-ung` | Câu hỏi về dị ứng → câu trả lời cố định "hỏi nhân viên" (F6) | Không |
| `du-phong` | AI lỗi / chậm → mô tả + nguyên liệu có sẵn của món (U007 3a) | Có |
| `het-luot` | Trong `details` của lỗi `429 HET_LUOT_AI` (`tra_loi`): mô tả + nguyên liệu có sẵn, không gọi AI (U007 1a) | — |

### `GET /api/ai/luot` → `{ "so_luot_con_lai": 18 }`

---

## 4. Mã lỗi server phần B

| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Sai dạng dữ liệu (lỗi zod của khung chung, kèm `details.issues`) |
| 400 | `CHUA_CHON_TIEU_CHI` | Gợi ý món mà không chọn tiêu chí nào |
| 403 | `SAI_NGUON` | Yêu cầu ghi từ trang lạ |
| 404 | `BAN_KHONG_HOP_LE` | `?ban=` không có hoặc Ngừng sử dụng |
| 404 | `KHONG_TIM_THAY_MON` | Hỏi về món không có / đang Ẩn |
| 404 | `NOT_FOUND` | Sai đường dẫn (khung chung) |
| 429 | `HET_LUOT_AI` | Hết 20 lượt (thiết bị) hoặc 60 lượt (IP) |
| 429 | `GUI_QUA_NHANH` | Quá 10 yêu cầu AI / phút |
| 500 | `INTERNAL_SERVER_ERROR` | Lỗi không lường trước (khung chung, không lộ chi tiết) |

---

## 5. API của Người A mà giao diện đang dùng

Đường dẫn theo PA3 6.2. Dữ liệu dưới đây là thứ **giao diện đang đọc** (bản gọi thật `client/src/khach/api/that.ts`,
bản giả `mock.ts`, kiểu dữ liệu `kieu.ts`). Người A làm đúng tên trường này thì chỉ cần tắt mock là chạy.
Cột "lỗi" ghi trường nằm trong `details`.

| API | Gửi | Trả về / lỗi giao diện xử lý |
|---|---|---|
| `GET /api/phien/trang-thai?ban={ma_qr}` | — | `{ da_vao_ban, ten_ban, ma_phien?, trang_thai_phien? }` |
| `POST /api/phien/vao` | `{ ban, ma_truy_cap }` | `{ ma_phien, ten_ban }` · `401 SAI_MA {so_lan_con_lai}` · `429 DANG_BI_KHOA {khoa_den}` (ISO) · `409 BAN_CHUA_MO` |
| `POST /api/don` | `{ ma_yeu_cau, ban, mon: [{ ma_mon, so_luong, ghi_chu, gia_khach_thay }] }` | `{ ma_don }` · `409 GIA_DOI {gia_moi:[{ma_mon,gia}]}` · `422 MON_KHONG_CON {ma_mon:[...]}` · `422 QUA_20_MON` · `403 PHIEN_DA_CHOT` · `403 PHIEN_KHONG_HOP_LE` |
| `GET /api/phien/don?ban={ma_qr}&lang=vi` | — | xem dưới |
| `POST /api/phien/chot` | `{ xac_nhan: true, ban }` | **hoá đơn** (dạng như dưới) · `409 CHUA_CO_MON` |
| `GET /api/hoa-don/{id}` | — | hoá đơn; đọc được cả sau khi phiên đóng (để hiện lời cảm ơn) |
| `PUT /api/hoa-don/{id}/hinh-thuc` | `{ hinh_thuc: "Chuyển khoản" }` | hoá đơn · `409 HOA_DON_KHONG_HOP_LE` |
| `POST /api/hoa-don/{id}/da-chuyen-khoan` | — | hoá đơn (hoặc `204`, giao diện sẽ tự đọc lại) |

Gửi lại cùng `ma_yeu_cau` phải trả lại **đúng đơn cũ** (B5). Giao diện gửi thêm `ban` / `?ban=`;
server có thể bỏ qua nếu đã biết bàn từ `device_token`.

**`GET /api/phien/don`:**

```json
{
  "ten_ban": "Bàn 03",
  "trang_thai_phien": "Đã chốt",
  "ma_hoa_don": 5001,
  "don": [{
    "ma_don": 801, "thoi_gian_gui": "2026-12-11T08:33:00Z",
    "mon": [{
      "ma_mtd": 1, "ma_mon": 101, "ten": "Phở bò tái", "so_luong": 1,
      "don_gia_luc_dat": 55000, "ghi_chu": "", "trang_thai": "Chờ", "ly_do_huy": null
    }]
  }]
}
```

**Hoá đơn:**

```json
{
  "ma_hoa_don": 5001, "tong_tien": 55000,
  "hinh_thuc_khach_chon": "Chuyển khoản", "hinh_thuc_tt": "Chuyển khoản",
  "trang_thai": "Chờ thanh toán", "da_bao_da_chuyen_khoan": false,
  "snapshot_ngan_hang": "970436 - Vietcombank", "snapshot_so_tai_khoan": "0000000000", "snapshot_ten_chu": "NHA HANG MAU"
}
```

Mã QR VietQR được **giao diện tự tạo** từ `snapshot_*`, `tong_tien` và nội dung `HD{ma_hoa_don}`
(`client/src/khach/viet-qr.ts`), nên server không phải gửi ảnh QR.

---

## 6. Socket.IO mà giao diện đang nghe

- Kết nối cùng địa chỉ trang, gửi kèm cookie. Mỗi lần kết nối (kể cả nối lại) giao diện gửi
  `phien:tham_gia { ban }` (`ban` = `ma_qr`); server kiểm tra `device_token` rồi cho vào phòng `phien:{ma_phien}`.
- Nối lại sau khi mất mạng → giao diện tự tải lại dữ liệu (có thể đã lỡ sự kiện).

| Sự kiện | Dữ liệu giao diện dùng | Màn hình |
|---|---|---|
| `mon:doi_trang_thai` | `{ ma_mtd, trang_thai, ly_do_huy? }` | M06 tải lại, báo khi món bị huỷ |
| `mon:het` | `{ ma_mon }` | Chưa màn nào nghe: khách thấy món Hết khi tải lại thực đơn; gửi đơn có món Hết vẫn bị chặn bằng `422` |
| `hoa_don:cap_nhat` | `{ ma_hoa_don, trang_thai }` | M06: `Đã thanh toán` → sang lời cảm ơn; M07 tải lại |
| `phien:thu_hoi` | — | Về M02 kèm thông báo (trừ khi vừa thanh toán xong) |

Thứ tự khi thu ngân xác nhận: `hoa_don:cap_nhat` **trước**, `phien:thu_hoi` **sau** (PA3 6.4). Giao diện đã xử lý đúng thứ tự này.

---

## 7. Đề xuất bổ sung vào PA3 (cần Người A đồng ý)

1. **`GET /api/phien/don` trả thêm `ma_hoa_don`** khi phiên `Đã chốt`. Nếu không, người thứ hai cùng bàn
   (không bấm Chốt) không biết mã hoá đơn để mở M07.
2. **Sự kiện `phien:tham_gia { ban }`** để vào phòng của bàn. PA3 6.4 có phòng `phien:{ma_phien}` nhưng chưa nói cách vào.
3. **`don:moi` cũng phát vào phòng của phiên** (PA3 chỉ phát cho `bep`). Để điện thoại khác cùng bàn thấy ngay đơn
   vừa gửi. Nếu không đồng ý: M06 vẫn đúng nhưng chỉ cập nhật khi bếp đổi trạng thái món hoặc khi tải lại.
4. **Mã BIN ngân hàng:** VietQR cần mã BIN 6 số. Nhánh `develop` đã có quy ước: cột `ngan_hang` lưu dạng
   `"970436 - Vietcombank"` (`client/src/lib/banks.ts`). Giao diện lấy 6 số đầu làm BIN; chỉ có tên thì tra bảng nhỏ
   (`timMaBin` trong `khach/viet-qr.ts`); không tra được thì không vẽ QR, chỉ hiện số tài khoản. Nên ghi quy ước này vào PA3.
