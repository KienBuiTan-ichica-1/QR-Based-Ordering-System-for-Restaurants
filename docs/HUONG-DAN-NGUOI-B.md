# Hướng dẫn đọc code — phần Người B (phía khách và AI)

Tài liệu này giải thích những gì đã làm trên nhánh `b`, cách chạy, nên đọc theo thứ tự nào, và những gì còn chờ nhóm.

Mọi thứ bám theo **PA2 (yêu cầu)** và **PA3 (thiết kế)** trên nhánh `main`, bản ngày 09/12/2026.

---

## 1. Đã làm những gì

| Mã việc (PhanCongCongViec.md) | Đã làm | Còn lại / phụ thuộc |
|---|---|---|
| — | `docs/API-phia-khach.md`: chi tiết dữ liệu phần B + những gì giao diện chờ từ API của A + 4 đề xuất bổ sung PA3 | Người A xem mục 5–7 |
| B-01 | Cookie `device_token` (HttpOnly, SameSite=Lax, `Secure` khi production), kiểm tra `Origin` cho mọi yêu cầu ghi | Người A dùng lại middleware `ganThietBi` cho route vào bàn, gửi đơn |
| B-02 | `GET /api/menu?ban=&lang=` (ẩn món Ẩn, VI/EN, thiếu EN thì dùng VI, bàn sai / Ngừng sử dụng → 404), `PUT /api/thiet-bi/ngon-ngu` lưu vào cột `THIET_BI.ngon_ngu` | — |
| B-03 | Khung giao diện khách: React + Vite, ưu tiên điện thoại từ 360 px | Thử trên Safari (iPhone) |
| B-04 | M01 Thực đơn (có nút 💬 hỏi AI trên từng món), M02 Nhập mã, M03 Giỏ hàng | Ghép API thật của Người A |
| B-05 | M06 Đơn của bàn + Chốt đơn (có hỏi xác nhận), M07 Thanh toán theo mã hoá đơn: tiền mặt / chuyển khoản, VietQR, "Tôi đã chuyển khoản", lời cảm ơn | API `phien/*`, `hoa-don/*` là của Người A |
| B-06 | Chuỗi VI/EN trong `vi.json`, `en.json` | — |
| B-07 | Nghe Socket.IO (`useRealtimePhien`), hiện trạng thái kết nối, nối lại thì tải lại; xử lý đúng thứ tự `hoa_don:cap_nhat` → `phien:thu_hoi` | Server Socket.IO là của Người A |
| B-08 | `POST /api/ai/goi-y`, `POST /api/ai/hoi-dap`, `GET /api/ai/luot`; gọi Claude (ép trả JSON, 10 giây, dự phòng); 20 lượt/thiết bị/24 giờ bằng bảng `LUOT_HOI_AI`, 60 lượt/IP, 10 yêu cầu/phút | Người giữ key tự điền `ANTHROPIC_API_KEY` vào `.env` của server |
| B-09 | M04 Gợi ý món (bắt buộc chọn ≥ 1 tiêu chí, ngân sách = giá tối đa mỗi món, hết lượt vẫn có gợi ý cơ bản); M05 Hỏi về **một món** (câu hỏi nhanh theo PA2, dị ứng trả lời cố định, hết lượt / AI lỗi thì hiện mô tả có sẵn) | — |
| B-10 | AI giả có 4 chế độ: bình thường, dữ liệu bậy, lỗi, chậm | — |
| B-11 | Test tự động: server 76 test, client 13 test. Đã chạy thử trên trình duyệt 360 px các luồng M01 → M07 | Ghi kết quả vào tài liệu kiểm thử của nhóm (TC-08, TC-16, TC-20 trong PA4) |

**Đã kiểm tra:**
- `server`: `npm test` → 5 tệp, 76 test đạt. Có test chạy **SQL thật** bằng PGlite (PostgreSQL chạy trong Node, không cần cài).
- `client`: `npm test` → 2 tệp, 13 test đạt (VietQR, đổi tên trường/enum); `npm run build` chạy được.
- Trên trình duyệt (chế độ mock, 360 px), không có lỗi trong Console:
  - Bàn 09 (Ngừng sử dụng) → báo QR không hợp lệ.
  - M05 hỏi về Bún bò Huế; hết lượt → hiện mô tả + nguyên liệu có sẵn kèm ghi chú.
  - M04: chưa chọn gì thì nút bị khoá; hết lượt + "Ngọt" + tối đa 30.000đ → vẫn có 2 gợi ý cơ bản, món 50.000đ bị loại.
  - Nhập mã → gửi đơn → bếp huỷ một món (tạm tính tự trừ) → chốt → M07 `/thanh-toan/5001` → chuyển khoản → QR → báo đã chuyển → thu ngân xác nhận → lời cảm ơn.
  - Đang ở M06 mà thu ngân xác nhận → tự sang lời cảm ơn, không bị đẩy về màn nhập mã.
- Bản gọi API thật (`that.js`) chạy với server phần B qua proxy của Vite: thực đơn, bàn 09 → 404, gợi ý, hỏi đáp, dị ứng, đổi ngôn ngữ, lượt còn lại đều trả đúng dạng như mock.

**Chưa kiểm tra:**
- Chưa gọi Claude thật vì chưa có key. Phần gọi Claude chỉ được test bằng client giả.
- Chưa chạy với PostgreSQL thật, chỉ chạy với PGlite.
- Chưa ghép với server của Người A (vào bàn, đơn, hoá đơn, Socket.IO vẫn là mock).

---

## 2. Cách chạy

Cần Node.js 20 trở lên.

**Chỉ giao diện (không cần server):**

```powershell
cd client
npm install
npm run dev
```

Mở `http://localhost:5173`, bấm "Bàn 03". Mã bàn giả là **482915**.

**Server phần B:**

```powershell
cd server
npm install
copy .env.example .env
npm run dev
```

- `DATABASE_URL` để trống thì server dùng dữ liệu mẫu trong bộ nhớ.
- Có PostgreSQL thì chạy `db/tam-thoi-phan-B.sql` để tạo bảng, rồi điền `DATABASE_URL`.
  Tệp SQL này chỉ dùng tạm; khi Người A có migration chính thức (A-01) thì bỏ.
- `AI_PROVIDER=gia` là AI giả, không tốn tiền. Muốn dùng Claude thật: đặt `AI_PROVIDER=claude` và tự điền `ANTHROPIC_API_KEY` vào `.env`. **Không** đưa `.env` lên Git.

**Giao diện gọi server thật:** trong `client/.env` đặt `VITE_DUNG_MOCK=false`. Vite chuyển `/api` và `/socket.io` sang cổng 3000.
Lúc này chỉ thực đơn và AI chạy được. Vào bàn, gửi đơn, hoá đơn phải đợi server của Người A.

**Chạy test:**

```powershell
cd server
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

Mỗi tệp đều có chú thích tiếng Việt ở đầu và ở các chỗ quan trọng.

**Bước 1 — Yêu cầu và hợp đồng (30 phút)**
1. PA2 trên `main`: đọc F1–F9 (AI), U006, U007 (gợi ý, hỏi đáp).
2. PA3 mục 6 (API) và `docs/API-phia-khach.md`: giao diện gửi gì, server trả gì, mã lỗi, Socket.IO.

**Bước 2 — Lớp gọi API ở giao diện (30 phút)**

3. `client/src/api/index.js`: cửa duy nhất để màn hình gọi API, đổi giữa mock và thật.
4. `client/src/api/doiDuLieu.js` + `doiDuLieu.test.js`: **đọc kỹ**. Server dùng `ma_mon`, `'Đang làm'`; giao diện dùng `maMon`, `'DangLam'`. Tệp này đổi qua lại ở một chỗ duy nhất.
5. `client/src/api/that.js`: gọi backend thật bằng `fetch`, đúng đường dẫn PA3.
6. `client/src/api/mock.js`: **đọc kỹ**. Đây là "server giả": khoá 5 lần sai (A6), giá đổi (B4), chống gửi trùng (B5), chốt đơn, hoá đơn, lượt AI. Người A sẽ viết đúng các luật này ở server thật.
7. `client/src/api/useThucDon.js`: hook tải thực đơn theo ngôn ngữ và bàn, có bộ nhớ đệm.

**Bước 3 — Khung ứng dụng (15 phút)**

8. `client/src/main.jsx` → `App.jsx`: đường dẫn nào mở màn hình nào (để ý `hoi-dap/:maMon`, `thanh-toan/:maHoaDon`).
9. `client/src/i18n/index.js`, `vi.json`: cách dùng `t('m01.them')`.
10. `client/src/gio-hang/GioHangContext.jsx`: giỏ hàng dùng chung (React Context).

**Bước 4 — Bảy màn hình (1 giờ 30 phút)**

11. `M01ThucDon.jsx`, `M02NhapMa.jsx`: tải dữ liệu, 6 ô nhập mã, đồng hồ đếm ngược.
12. `M03GioHang.jsx`: **đọc kỹ hàm `guiDon`** (chống gửi trùng bằng `maYeuCau`, xử lý 409/422/403).
13. `client/src/realtime/useRealtimePhien.js`: **đọc kỹ**. Kết nối Socket.IO, vào phòng của bàn, nối lại thì tải lại dữ liệu.
14. `M06DonCuaBan.jsx`: nhận sự kiện là tải lại cả danh sách. Để ý cờ `daThanhToan` (vì sao: đọc chú thích).
15. `client/src/vietQR.js` + `vietQR.test.js`: mã VietQR là chuỗi "mã–độ dài–giá trị" (EMVCo) cộng mã kiểm tra CRC16; `timMaBin` tra mã ngân hàng từ tên.
16. `M07ThanhToan.jsx`: chọn hình thức, QR từ thông tin tài khoản lưu trong hoá đơn, chờ thu ngân xác nhận.
17. `M04GoiYMon.jsx`, `M05HoiDap.jsx`: gửi yêu cầu AI, hiện lượt còn lại, xử lý 429 có kèm nội dung dự phòng.

**Bước 5 — Server (1 giờ 15 phút)**

18. `server/src/index.js` → `app.js`: server khởi động, gắn middleware, gắn route. Để ý `taoUngDung({ kho, nhaCungCapAi, ... })`: mọi thứ được **truyền vào**, nên test thay được CSDL thật bằng bộ nhớ, AI thật bằng AI giả.
19. `server/src/middleware/thietBi.js`, `kiemTraOrigin.js`, `loi.js`: cookie thiết bị, chặn yêu cầu lạ, lỗi dạng `{ code, message }`, kiểm tra dữ liệu bằng zod.
20. `server/src/modules/menu/`: theo lớp **route → service → repository**.
    - `menu.route.js` nhận yêu cầu, kiểm tra `?ban=`.
    - `menu.service.js` chọn chữ theo ngôn ngữ, đổi sang tên trường PA3.
    - `menu.repository.js`, `ban.repository.js` viết SQL. Mỗi tệp có hai bản: PostgreSQL và bộ nhớ, dùng giống hệt nhau.
    - `giaTri.js`: đổi giá trị có dấu trong CSDL (`'Ngọt'`) sang mã trong code (`'Ngot'`).
21. `server/src/modules/ai/goiY.js`: "không tin AI": lọc lại, ngân sách mỗi món, dự phòng, giới hạn 10 giây.
22. `server/src/modules/ai/gioiHanLuot.js` + `luotAi.repository.js` + `server/src/db/giaoDich.js`: đếm lượt trong 24 giờ. Mỗi lượt một dòng; một **giao dịch** khoá theo thiết bị (`pg_advisory_xact_lock`) rồi đếm và ghi, nên hai yêu cầu cùng lúc không vượt được 20.
23. `server/src/modules/ai/hoiDap.js`: câu hỏi dị ứng, thông tin có sẵn của món khi AI lỗi.
24. `server/src/modules/ai/nhaCungCap.claude.js`: gọi Claude, ép trả đúng dạng JSON bằng zod; hỏi đáp chỉ gửi dữ liệu của một món. Đọc cùng `nhaCungCap.gia.js` (AI giả).
25. `server/src/modules/ai/ai.route.js`: ghép tất cả lại.
26. Các tệp `*.test.js`: đọc tên test là hiểu luật. Thử sửa một con số trong `goiY.js` rồi chạy `npm test` xem test báo gì.

`styles.css` đọc lướt là đủ.

---

## 4. Kiến thức cần nắm (theo thứ tự ưu tiên)

| Chủ đề | Dùng ở đâu | Tài liệu |
|---|---|---|
| JavaScript hiện đại: `async/await`, `Promise`, `map/filter/reduce`, destructuring, spread | Khắp nơi | javascript.info (phần 1) |
| React: component, props, `useState`, `useEffect`, `useCallback`, `useRef` | Mọi màn hình | react.dev → Learn |
| React Router: `useParams`, `useNavigate`, `useLocation` | Mọi màn hình | reactrouter.com |
| i18next | Mọi màn hình | react.i18next.com |
| Socket.IO client: `io()`, `on`, `emit`, sự kiện `connect`/`disconnect` | `useRealtimePhien.js` | socket.io/docs/v4/client-api |
| Express 5: router, middleware, `req/res`, xử lý lỗi | `server/src` | expressjs.com |
| zod: khai báo dạng dữ liệu, `safeParse`, `transform` | `middleware/loi.js`, `ai.route.js` | zod.dev |
| SQL PostgreSQL: `JOIN`, `GROUP BY`, giao dịch (`BEGIN/COMMIT`), khoá | `*.repository.js` | postgresql.org/docs |
| Vitest + supertest | `*.test.js` | vitest.dev |
| Claude API: structured output, `stop_reason` | `nhaCungCap.claude.js` | docs.claude.com |

---

## 5. Việc tiếp theo, theo thứ tự

0. **Chuyển code sang khung chung trên nhánh `develop`.** Ngày 10/12, HoangGion đã dựng khung của cả nhóm
   bằng **TypeScript** (Tailwind, knex migration 15 bảng, CI) và để sẵn chỗ trống cho phần B:
   `server/src/modules/menu/menu.routes.ts`, `ai/ai.routes.ts`, `thiet-bi/thiet-bi.routes.ts` (đang trả 501)
   và `client/src/pages/khach/CustomerPlaceholderPage.tsx`. Code trên nhánh `b` viết bằng JavaScript và có
   khung riêng, nên **không gộp thẳng vào `develop` được**: phải chép logic sang các tệp `.ts` đó.
   Logic, luật, test và mock ở nhánh `b` dùng lại gần như nguyên vẹn; phần phải làm lại chủ yếu là
   kiểu dữ liệu TypeScript, knex thay cho `pg`, và Tailwind thay cho `styles.css`.
1. **Gửi Người A mục 5–7 của `docs/API-phia-khach.md`**: tên trường giao diện đang đọc và 4 đề xuất bổ sung PA3.
2. Khi A có migration (A-01): bỏ `db/tam-thoi-phan-B.sql`, cho `pg.test.js` chạy trên migration mới, chạy lại `npm test`.
3. Khi A có API vào bàn / đơn / hoá đơn: đặt `VITE_DUNG_MOCK=false` và chạy lại các tình huống ở mục 2.
4. Người giữ key chạy thử `AI_PROVIDER=claude` một lần để xem câu trả lời thật (đặc biệt câu hỏi ngoài lề và câu hỏi không có thông tin).
5. Ghi kết quả chạy TC-08, TC-16, TC-20 (PA4) vào tài liệu kiểm thử.

---

## 6. Những chỗ mình tự quyết (PA2/PA3 chưa nói rõ) — nên báo nhóm

- **Hết lượt AI trả `429` kèm nội dung dự phòng** trong thân lỗi (`goi_y` hoặc `tra_loi`). Như vậy vừa đúng PA3 (429) vừa đúng PA2 (hết lượt vẫn có gợi ý / mô tả).
- **Giá trị enum có dấu** (`'Ngọt'`, `'Còn'`) ở API, giống CSDL; code bên trong dùng mã không dấu.
- **Mã BIN ngân hàng** lấy từ 6 số đầu của `ngan_hang` (`"970436 - Vietcombank"`, quy ước trên `develop`); chỉ có tên thì tra bảng nhỏ.
- **Gợi ý và hỏi đáp dùng chung 20 lượt**; thêm 60 lượt/IP để chặn xoá cookie lấy lượt mới.

## 7. Hạn chế đã biết

- **Ảnh món:** đang hiện ô màu kèm chữ cái đầu. Khi có API ảnh của Người C thì đổi sang `<img>`.
- **Món Hết theo thời gian thực:** chưa màn nào nghe `mon:het`; khách thấy khi tải lại, gửi đơn vẫn bị chặn đúng.
- **Mock lưu trạng thái trong localStorage:** chỉ để phát triển. Server thật phải tự nhớ theo `device_token`.
- **Giới hạn 60 lượt/IP và 10 yêu cầu/phút** đếm trong bộ nhớ: khởi động lại server là mất, chạy nhiều server thì mỗi server đếm riêng. Với đồ án là đủ.
- **Khi deploy sau proxy** (Render, Nginx…) phải đặt `TRUST_PROXY=1`, nếu không mọi khách bị tính chung một IP.
