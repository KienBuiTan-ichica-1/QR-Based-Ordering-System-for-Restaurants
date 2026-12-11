# Hướng dẫn đọc code — phần Người B (phía khách và AI)

Tài liệu này giải thích những gì đã làm trên nhánh `b`, cách chạy, nên đọc theo thứ tự nào, và những gì còn chờ nhóm.

- Mọi thứ bám theo **PA2 (yêu cầu)** và **PA3 (thiết kế)** trên nhánh `main`.
- Code nằm trên **khung TypeScript chung của nhóm** (nhánh `develop`): Express + knex + zod ở server, React + Vite + Tailwind ở client.
- Nhánh `b` = `develop` + phần B. Bản JavaScript riêng làm trước đó (commit `aa68bb6`) đã được chuyển hết sang khung này rồi bỏ đi.

---

## 1. Đã làm những gì

| Mã việc (PhanCongCongViec.md) | Đã làm | Còn lại / phụ thuộc |
|---|---|---|
| — | `docs/API-phia-khach.md`: dữ liệu phần B gửi/nhận, những gì giao diện chờ từ API của A, 4 đề xuất bổ sung PA3 | Người A xem mục 5–7 |
| B-01 | Cookie `device_token` (HttpOnly, SameSite=Lax, `Secure` theo `COOKIE_SECURE`), kiểm tra `Origin` cho mọi yêu cầu ghi | Người A dùng lại middleware `ganThietBi` cho route vào bàn, gửi đơn |
| B-02 | `GET /api/menu?ban=&lang=` (ẩn món Ẩn, VI/EN, thiếu EN thì dùng VI, bàn sai / Ngừng sử dụng → 404), `PUT /api/thiet-bi/ngon-ngu` lưu vào `thiet_bi.ngon_ngu` | — |
| B-03 | Giao diện khách trong khung chung, Tailwind, ưu tiên điện thoại từ 360 px | Thử trên Safari (iPhone) |
| B-04 | M01 Thực đơn (nút 💬 hỏi AI trên từng món), M02 Nhập mã, M03 Giỏ hàng | Ghép API thật của Người A |
| B-05 | M06 Đơn của bàn + Chốt đơn (có hỏi xác nhận), M07 Thanh toán: tiền mặt / chuyển khoản, VietQR, "Tôi đã chuyển khoản", lời cảm ơn | API `phien/*`, `hoa-don/*` là của Người A |
| B-06 | Chuỗi VI/EN trong `khach/i18n/vi.ts`, `en.ts` (TypeScript bắt lỗi nếu bản EN thiếu câu) | — |
| B-07 | Nghe Socket.IO (`useRealtimePhien`), hiện trạng thái kết nối, nối lại thì tải lại; xử lý đúng thứ tự `hoa_don:cap_nhat` → `phien:thu_hoi` | Server Socket.IO là của Người A |
| B-08 | `POST /api/ai/goi-y`, `POST /api/ai/hoi-dap`, `GET /api/ai/luot`; gọi Claude (ép trả JSON, 10 giây, dự phòng); 20 lượt/thiết bị/24 giờ bằng bảng `luot_hoi_ai`, 60 lượt/IP, 10 yêu cầu/phút | Người giữ key tự điền `AI_API_KEY` vào `.env` |
| B-09 | M04 Gợi ý món (bắt buộc chọn ≥ 1 tiêu chí, ngân sách = giá tối đa mỗi món, hết lượt vẫn có gợi ý cơ bản); M05 Hỏi về **một món** (câu hỏi nhanh theo PA2, dị ứng trả lời cố định, hết lượt / AI lỗi thì hiện mô tả có sẵn) | — |
| B-10 | AI giả có 4 chế độ: bình thường, dữ liệu bậy, lỗi, chậm (`AI_GIA_CHE_DO`) | — |
| B-11 | Test tự động: server 44 test phần B, client 18 test. Đã chạy thử trên trình duyệt 360 px các luồng M01 → M07 | Ghi kết quả vào tài liệu kiểm thử của nhóm (TC-08, TC-16, TC-20 trong PA4) |

**Đã kiểm tra:**
- `server`: `npm run lint`, `npm run typecheck`, `npm run build` sạch. `npm test` → 53 test đạt (phần B 44: 21 test logic AI không cần CSDL + 23 test chạy trên **PostgreSQL thật** sau `npm run db:migrate:test`; phần C 9).
- `client`: `npm run lint`, `npm run typecheck`, `npm run build` sạch; `npm test` → 18 test (VietQR, đổi tên trường/enum).
- Trên trình duyệt, chế độ mock, 360 px:
  - Bàn 09 (Ngừng sử dụng) → báo QR không hợp lệ.
  - Nhập sai mã → "còn 4 lần"; mã đúng → giỏ hàng.
  - Giá đổi khi gửi → báo và cập nhật giá → gửi lại được → M06.
  - Bếp làm món (cập nhật trực tiếp), bếp huỷ một món (tạm tính tự trừ), đổi VI/EN.
  - Chốt (hộp xác nhận) → M07 → chuyển khoản → QR → "Tôi đã chuyển khoản" → thu ngân xác nhận → lời cảm ơn, không bị đẩy về màn nhập mã.
  - M04: chưa chọn gì thì nút bị khoá; chọn Ngọt + Chua → 3 gợi ý, lượt còn 19.
  - M05: câu hỏi nhanh, câu hỏi dị ứng (khung vàng, không trừ lượt), hết lượt → mô tả có sẵn.
- Chế độ thật (server :4000 + PostgreSQL có dữ liệu mẫu của nhóm): thực đơn thật (có món Hết), đổi sang EN, M05 hỏi đáp, lượt AI giảm đúng, mã món sai → 404.

**Chưa kiểm tra:**
- Chưa gọi Claude thật vì chưa có key. Phần gọi Claude chỉ được test bằng client giả.
- Chưa ghép với API của Người A (vào bàn, đơn, hoá đơn, Socket.IO vẫn là mock). Ở chế độ thật, tiêu đề M01 chưa có tên bàn vì `GET /api/phien/trang-thai` chưa có.

---

## 2. Cách chạy

Cần Node.js 20 trở lên. Làm theo `README.md` của nhóm để cài, tạo `.env` ở **thư mục gốc**, chạy migration và seed.

**Chỉ giao diện, dữ liệu giả (mặc định):**

```powershell
cd client
npm run dev
```

Mở `http://localhost:5173/thu-khach`, bấm "Bàn 03". Mã bàn giả là **482915**. Trang `/thu-khach` chỉ có khi chạy dev.

**Giao diện gọi server thật:** tạo tệp `client/.env.development.local` (đã bị Git bỏ qua) với một dòng `VITE_DUNG_MOCK=false`, khởi động lại `npm run dev`, chạy server (`cd server`, `npm run dev`).
Mở `/ban/<ma_qr>`; lấy `ma_qr` ở trang quản lý bàn (M12) hoặc bảng `ban`. Lúc này chỉ thực đơn và AI chạy được; vào bàn, gửi đơn, hoá đơn phải đợi API của Người A.

**AI:** `AI_PROVIDER=gia` (mặc định) là AI giả, không tốn tiền. Muốn dùng Claude: đặt `AI_PROVIDER=claude` và tự điền `AI_API_KEY` vào `.env` ở thư mục gốc. `AI_MODEL` để trống = `claude-opus-5-5`. **Không** đưa `.env` lên Git.

**Chạy test:**

```powershell
cd server
npm run db:migrate:test
npm test
```

```powershell
cd client
npm test
```

### Thử các tình huống (chỉ ở chế độ mock)

Mở DevTools (F12) → Console, gõ:

| Lệnh | Để thử |
|---|---|
| `__mock.doiGia(101, 60000)` rồi gửi đơn có Phở bò | Giá đổi (409), giỏ tự cập nhật giá |
| `__mock.hetMon(301)` rồi gửi đơn có Trà đào | Món hết (422), món bị tô đỏ |
| `__mock.huyMon(1, 'Hết nguyên liệu')` khi đang ở M06 | Bếp huỷ món: gạch ngang, hiện lý do, tạm tính tự trừ |
| `__mock.aiLoi(true)` rồi dùng M04 / M05 | AI hỏng → gợi ý dự phòng theo thẻ vị / mô tả có sẵn của món |
| `__mock.hetLuotAi()` rồi dùng M04 / M05 | Hết 20 lượt → vẫn có gợi ý cơ bản / mô tả có sẵn |
| `__mock.xacNhanThanhToan()` khi đang ở M06 hoặc M07 | Thu ngân xác nhận → lời cảm ơn |
| `__mock.moLaiPhien()` khi đang ở M07 | Thu ngân mở lại phiên → quay về M06, gọi thêm được |
| `__mock.thuHoiPhien()` | Thu ngân cấp mã mới → khách về màn nhập mã |
| `__mock.xoaTrangThai()` rồi tải lại trang | Quên hết, bắt đầu lại |

Trạng thái món trong mock tự đổi: 8 giây sau khi gửi thành "Đang làm", 20 giây thành "Xong".

---

## 3. Đọc theo thứ tự này

Mỗi tệp đều có chú thích tiếng Việt ở đầu và ở các chỗ quan trọng. Đường dẫn dưới đây tính từ `client/src/` hoặc `server/src/`.

**Bước 1 — Yêu cầu và hợp đồng (30 phút)**
1. PA2 trên `main`: F1–F9 (AI), U006, U007 (gợi ý, hỏi đáp).
2. PA3 mục 6 (API) và `docs/API-phia-khach.md`: giao diện gửi gì, server trả gì, mã lỗi, Socket.IO.

**Bước 2 — Lớp gọi API ở giao diện (40 phút)**

3. `khach/api/kieu.ts`: **đọc đầu tiên**. Kiểu dữ liệu của mọi thứ giao diện dùng, và interface `ApiKhach` liệt kê đủ các hàm gọi API.
4. `khach/api/index.ts`: cửa duy nhất để màn hình gọi API, đổi giữa mock và thật bằng `VITE_DUNG_MOCK`.
5. `khach/api/doi-du-lieu.ts` + `.test.ts`: **đọc kỹ**. Server dùng `ma_mon`, `'Đang làm'`; giao diện dùng `maMon`, `'DangLam'`. Tệp này đổi qua lại ở một chỗ duy nhất.
6. `khach/api/that.ts`: gọi server thật qua `apiRequest` của nhóm (`lib/api.ts`). Lỗi luôn là `ApiError` có `code` và `details`.
7. `khach/api/loi.ts`: `maLoi(e)`, `chiTietLoi(e)` — cách màn hình đọc lỗi.
8. `khach/api/mock.ts`: **đọc kỹ**. Đây là "server giả": khoá 5 lần sai (A6), giá đổi (B4), chống gửi trùng (B5), chốt đơn, hoá đơn, lượt AI. Người A sẽ viết đúng các luật này ở server thật.
9. `khach/api/use-thuc-don.ts`: hook tải thực đơn theo ngôn ngữ và bàn, có bộ nhớ đệm.

**Bước 3 — Khung (15 phút)**

10. `App.tsx`: các đường dẫn `/ban/:maQr/...`. `pages/khach/KhachLayout.tsx` có bản đồ đường dẫn → màn hình.
11. `khach/i18n/index.ts`, `vi.ts`: cách dùng `t('m01.them')`.
12. `khach/gio-hang/gio-hang-context.ts` + `GioHangProvider.tsx`: giỏ hàng dùng chung (React Context), lưu theo bàn.
13. `khach/thanh-phan/KhungTrang.tsx`, `lop.ts`: thanh tiêu đề, thanh dưới, hộp thông báo, các class Tailwind dùng lại.

**Bước 4 — Bảy màn hình, trong `pages/khach/` (1 giờ 30 phút)**

14. `M01ThucDonPage.tsx`, `M02NhapMaPage.tsx`: tải dữ liệu, 6 ô nhập mã, đồng hồ đếm ngược.
15. `M03GioHangPage.tsx`: **đọc kỹ hàm `guiDon`** (chống gửi trùng bằng `maYeuCau`, xử lý 409/422/403).
16. `khach/realtime.ts`: **đọc kỹ**. Kết nối Socket.IO, vào phòng của bàn, nối lại thì tải lại dữ liệu.
17. `M06DonCuaBanPage.tsx`: nhận sự kiện là tải lại cả danh sách. Để ý cờ `daThanhToan` (vì sao: đọc chú thích).
18. `khach/viet-qr.ts` + `.test.ts`: mã VietQR là chuỗi "mã–độ dài–giá trị" (EMVCo) cộng mã kiểm tra CRC16; `timMaBin` tra mã ngân hàng.
19. `M07ThanhToanPage.tsx`: chọn hình thức, QR từ thông tin tài khoản lưu trong hoá đơn, chờ thu ngân xác nhận.
20. `M04GoiYMonPage.tsx`, `M05HoiDapPage.tsx`: gửi yêu cầu AI, hiện lượt còn lại, xử lý 429 có kèm nội dung dự phòng.

**Bước 5 — Server (1 giờ 15 phút)**

21. `app.ts` (của nhóm): thứ tự middleware và chỗ gắn `menuRouter`, `aiRouter`, `thietBiRouter`. `utils/async-handler.ts`: Express 4 không tự bắt lỗi của hàm `async`, nên mọi route phần B bọc qua `asyncHandler`.
22. `middlewares/thiet-bi.ts`, `kiem-tra-origin.ts`: cookie thiết bị, chặn yêu cầu ghi từ trang lạ. Lỗi dùng `AppError` của nhóm; trường thêm nằm trong `details`.
23. `modules/thiet-bi/`: ngôn ngữ đã lưu của thiết bị.
24. `modules/menu/`: theo lớp **routes → service → repository**.
    - `menu.routes.ts` kiểm tra `?ban=` (mã QR, hoặc số bàn) và `?lang=` bằng zod.
    - `menu.service.ts` chọn chữ theo ngôn ngữ, bỏ món Ẩn.
    - `menu.repository.ts` viết truy vấn knex (`array_agg` gom thẻ vị).
    - Mỗi phần nhận "kho" được **truyền vào** (`taoKhoMenu(layDb)`), nên test thay được bằng dữ liệu khác.
25. `modules/ai/goi-y.ts`: "không tin AI": lọc lại, ngân sách mỗi món, dự phòng, giới hạn 10 giây.
26. `modules/ai/gioi-han-luot.ts` + `luot-ai.repository.ts`: đếm lượt trong 24 giờ. Mỗi lượt một dòng; một **giao dịch** khoá theo thiết bị (`pg_advisory_xact_lock`) rồi đếm và ghi, nên hai yêu cầu cùng lúc không vượt được 20.
27. `modules/ai/hoi-dap.ts`: câu hỏi dị ứng, thông tin có sẵn của món khi AI lỗi.
28. `modules/ai/nha-cung-cap.claude.ts`: gọi Claude, ép trả đúng dạng JSON bằng zod; hỏi đáp chỉ gửi dữ liệu của một món. Đọc cùng `nha-cung-cap.gia.ts` (AI giả) và `nha-cung-cap.ts` (chọn theo `AI_PROVIDER`).
29. `modules/ai/ai.routes.ts`: ghép tất cả lại.
30. `server/tests/part-b-ai-logic.test.ts`, `part-b.test.ts`: đọc tên test là hiểu luật. Thử sửa một con số trong `goi-y.ts` rồi chạy `npm test` xem test báo gì.

---

## 4. Kiến thức cần nắm (theo thứ tự ưu tiên)

| Chủ đề | Dùng ở đâu | Tài liệu |
|---|---|---|
| JavaScript hiện đại: `async/await`, `Promise`, `map/filter/reduce`, destructuring, spread | Khắp nơi | javascript.info (phần 1) |
| TypeScript: `interface`, `type`, kiểu hợp (`'Con' \| 'Het'`), generic `<T>`, `Partial` | Khắp nơi | typescriptlang.org → Handbook |
| React: component, props, `useState`, `useEffect`, `useCallback`, `useRef` | Mọi màn hình | react.dev → Learn |
| React Router: `useParams`, `useNavigate`, `useLocation`, route lồng nhau + `<Outlet/>` | Mọi màn hình | reactrouter.com |
| Tailwind: đọc được class như `flex gap-2 px-3 rounded-lg` | Mọi màn hình | tailwindcss.com/docs |
| i18next | Mọi màn hình | react.i18next.com |
| Socket.IO client: `io()`, `on`, `emit`, `connect`/`disconnect` | `khach/realtime.ts` | socket.io/docs/v4/client-api |
| Express 4: router, middleware, `req/res`, xử lý lỗi | `server/src` | expressjs.com |
| zod: khai báo dạng dữ liệu, `parse` | `*.routes.ts` | zod.dev |
| knex + SQL PostgreSQL: `join`, `groupBy`, giao dịch, khoá | `*.repository.ts` | knexjs.org, postgresql.org/docs |
| Vitest + supertest | `*.test.ts` | vitest.dev |
| Claude API: structured output, `stop_reason` | `nha-cung-cap.claude.ts` | docs.claude.com |

---

## 5. Việc tiếp theo, theo thứ tự

1. **Báo nhóm** những thay đổi chạm tới phần chung (mục 6) và gửi Người A mục 5–7 của `docs/API-phia-khach.md`.
2. Khi A có API vào bàn / đơn / hoá đơn / Socket.IO: tắt mock (mục 2) và chạy lại các tình huống ở mục 2.
3. Người giữ key chạy thử `AI_PROVIDER=claude` một lần để xem câu trả lời thật (đặc biệt câu hỏi ngoài lề và câu hỏi không có thông tin).
4. Ghi kết quả chạy TC-08, TC-16, TC-20 (PA4) vào tài liệu kiểm thử.
5. Mở pull request từ `b` vào `develop` khi nhóm đồng ý.

---

## 6. Những chỗ mình tự quyết hoặc đã sửa phần chung — nên báo nhóm

- **`.env.example` ở thư mục gốc:** `AI_PROVIDER` đổi từ `openai` sang `gia` (mặc định AI giả, không tốn tiền); `AI_MODEL` để trống = `claude-opus-5-5`; thêm `AI_GIA_CHE_DO`, `AI_LUOT_MOI_IP`. Ai đã có `.env` thì không ảnh hưởng.
- **`server/src/config/env.ts`, `types/express.d.ts`, `index.ts`:** thêm biến AI, `req.deviceToken`, và việc dọn lượt AI cũ mỗi giờ.
- **`client/package.json`:** thêm `vitest` (bản 3, dùng chung Vite 6 của client) và lệnh `npm test`. CI của client hiện chưa chạy test này.
- **Trường thêm của lỗi nằm trong `details`** (vd `details.so_lan_con_lai`), theo `AppError` của nhóm. Người A cần trả lỗi theo cách này để giao diện đọc được.
- **Hết lượt AI trả `429` kèm nội dung dự phòng** trong `details` (`goi_y` hoặc `tra_loi`). Như vậy vừa đúng PA3 (429) vừa đúng PA2 (hết lượt vẫn có gợi ý / mô tả).
- **Tham số `ban` = chuỗi `ma_qr` trên đường dẫn QR** (`/ban/:maQr`). Mọi API phía khách gửi `ban` dưới dạng chuỗi này; server phần B nhận cả `ma_qr` lẫn số `ma_ban`.
- **Giá trị enum có dấu** (`'Ngọt'`, `'Còn'`) ở API, giống CSDL; giao diện dùng mã không dấu.
- **Mã BIN ngân hàng** lấy từ 6 số đầu của `ngan_hang` (`"970436 - Vietcombank"`, quy ước của `lib/banks.ts`); chỉ có tên thì tra bảng nhỏ.
- **Gợi ý và hỏi đáp dùng chung 20 lượt**; thêm 60 lượt/IP để chặn xoá cookie lấy lượt mới.

## 7. Hạn chế đã biết

- **Ảnh món:** chưa có ảnh thì hiện ô màu kèm chữ cái đầu; có `hinh_anh` thì hiện ảnh.
- **Món Hết theo thời gian thực:** chưa màn nào nghe `mon:het`; khách thấy khi tải lại, gửi đơn vẫn bị chặn đúng.
- **Mock lưu trạng thái trong localStorage:** chỉ để phát triển. Server thật phải tự nhớ theo `device_token`.
- **Giới hạn 60 lượt/IP và 10 yêu cầu/phút** đếm trong bộ nhớ: khởi động lại server là mất, chạy nhiều server thì mỗi server đếm riêng. Với đồ án là đủ.
- **Khi deploy sau proxy** (Render, Nginx…) phải bật `app.set('trust proxy', 1)` trong `app.ts`, nếu không mọi khách bị tính chung một IP. Khung chung hiện chưa có dòng này.
- **`ConfirmModal` của nhóm** chỉ có chữ tiếng Việt, nên M06 dùng `Modal` với nút tự dịch.
