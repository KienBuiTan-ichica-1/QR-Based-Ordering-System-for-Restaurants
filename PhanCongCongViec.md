# PHÂN CÔNG CÔNG VIỆC HOÀN THIỆN SẢN PHẨM

**Dự án:** Hệ thống quản lý bàn, gọi món bằng QR và tư vấn món ăn bằng AI  
**Phạm vi:** biến PA1–PA3 và tài liệu kiểm thử thành sản phẩm chạy được (backend, frontend, AI, triển khai)  
**Nguồn chuẩn:** PA2 (yêu cầu A1–N10, use case U001–U015), PA3 (kiến trúc, 15 bảng, API mục 6, màn hình M01–M14), tài liệu kiểm thử (TC-01 đến TC-25)

> Các lựa chọn công nghệ ngoài PA1–PA3 (TypeScript, thư viện cụ thể…) là **đề xuất**. Cả nhóm chốt ở giai đoạn G0 và ghi lại vào README.

---

## 1. Nguyên tắc chia việc

1. **Chia theo luồng nghiệp vụ (vertical slice):** mỗi người sở hữu trọn một nhóm tính năng từ API đến màn hình, ít phải chờ nhau hơn so với chia "một người backend, một người frontend".
2. **API là hợp đồng:** bảng API ở PA3 mục 6 là nguồn chuẩn. Muốn đổi API thì sửa PA3 mục 6 trước, báo cả nhóm, rồi mới sửa code.
3. **Làm song song bằng mock:** frontend dùng dữ liệu giả theo đúng hợp đồng API cho tới khi backend xong.
4. **Chéo review:** mọi Pull Request do một người khác trong nhóm duyệt trước khi gộp.
5. **Xong là phải có kiểm thử:** mỗi tính năng chỉ coi là xong khi các test case liên quan trong tài liệu kiểm thử đã được chạy thử trên bản build.

Gọi 3 người là **Người A**, **Người B**, **Người C**. Tên cụ thể điền ở mục 9.

---

## 2. Ngôn ngữ, công cụ và thư viện

PA1 đã chốt: React, Node.js (Express), PostgreSQL, Socket.IO, Windows Server, VietQR (không tích hợp cổng thanh toán). Phần còn lại là đề xuất.

| Nhóm | Lựa chọn | Ghi chú |
|---|---|---|
| Ngôn ngữ | TypeScript cho cả frontend và backend | Dùng chung kiểu dữ liệu của API; nếu nhóm chưa quen thì dùng JavaScript, quy ước không đổi |
| Frontend | React + Vite, React Router, Tailwind CSS (hoặc CSS Modules), `socket.io-client` | Mobile-first, kiểm tra từ 360 px (N6) |
| Đa ngôn ngữ | `react-i18next`, chuỗi nằm trong tệp JSON riêng | Thêm ngôn ngữ mới không sửa mã (N8) |
| Hiển thị QR | `qrcode.react` (hoặc thư viện tương đương) | Backend trả dữ liệu QR VietQR, frontend vẽ |
| Backend | Node.js, Express, `socket.io` | Cấu trúc theo tầng: route → controller → service → repository |
| CSDL | PostgreSQL; công cụ migration và truy vấn: Knex hoặc Prisma (chọn một) | DDL theo PA3 mục 4.2, gồm kiểu enum và partial unique index |
| Kiểm tra dữ liệu vào | `zod` hoặc `joi` | Giới hạn ghi chú 200 ký tự, 20 món/đơn, câu hỏi AI 300 ký tự |
| Bảo mật | `helmet`, băm mật khẩu bằng `bcrypt` hoặc `argon2`, cookie HttpOnly, chống CSRF (N3) | `device_token` đặt `SameSite=Lax`, kiểm tra `Origin` ở thao tác ghi của khách |
| Giới hạn tần suất | `express-rate-limit` hoặc bộ đếm tự viết | 5 đơn/phút/thiết bị (B4), 20 lượt hỏi AI/24 giờ (F9) |
| Upload ảnh | `multer` | Lưu tệp trên server, CSDL chỉ giữ đường dẫn |
| Log | `pino` hoặc `winston` | Ghi log lỗi (N9); không ghi nội dung câu hỏi AI (N10) |
| Dịch vụ AI | Nhà cung cấp LLM do nhóm chọn, gọi qua SDK hoặc HTTP | API key chỉ ở biến môi trường trên server |
| Triển khai | Windows Server, chạy server như dịch vụ (`node-windows` hoặc NSSM), reverse proxy có HTTPS | N9, N3 |
| Kiểm thử | Vitest hoặc Jest + Supertest (API), Playwright (giao diện), Postman (thử API tay) | Đối chiếu với tài liệu kiểm thử |
| Quản lý mã | Git + GitHub, nhánh `main` / `develop` / `feature/*`, commit theo mẫu `feat:`, `fix:`, `docs:` | PR cần 1 người duyệt |
| Chất lượng mã | ESLint + Prettier, chạy trước khi commit | |

Cấu trúc kho mã đề xuất:

```
/client        giao diện React (khách + nhân viên)
/server        API Express + Socket.IO
  /src/modules/ban-phien   don   bep   hoa-don   ai   menu   quan-ly   auth
/db            migrations, seed
/docs          PA1, PA2, PA3, kiểm thử, tài liệu này
```

---

## 3. Phân vai tổng quát

| | **Người A** | **Người B** | **Người C** |
|---|---|---|---|
| Chủ đề | Lõi nghiệp vụ: bàn, phiên, đơn, bếp, thanh toán, realtime | Phía khách và AI | Xác thực, quản lý, triển khai |
| Backend | `ban`, `phien`, `don`, `bep`, `hoa-don`, Socket.IO | `menu`, thiết bị và ngôn ngữ, mô-đun AI | `auth`, `quan-ly` (món, danh mục, bàn, QR, tài khoản nhận tiền, nhân viên) |
| Frontend | M08, M09, M10 (bếp, thu ngân) | M01 đến M07 (khách) | M11, M12, M13, M14 (quản lý và đăng nhập) |
| Bảng dữ liệu chính | `BAN`, `PHIEN`, `DON`, `MON_TRONG_DON`, `HOA_DON`, `PHIEN_TOKEN` | `THIET_BI`, `LUOT_HOI_AI`, đọc `MON`, `THE_VI` | `TAI_KHOAN_NHAN_VIEN`, `PHIEN_DANG_NHAP`, `TAI_KHOAN_NHAN_TIEN`, `MON`, `DANH_MUC`, `MON_THE_VI` |
| Use case chính | U002 đến U005, U008 đến U011 | U001, U003 (phía khách), U004 (phía khách), U006, U007, U010 (phía khách) | U012 đến U015 |
| Yêu cầu chính | A, B3–B7, C, D, N1, N4, N5 | B1, B2, B8, F, N2, N6, N7, N8, N10 | E, N3, N9, A1 |
| Test case phụ trách | TC-02 đến TC-07, TC-09 đến TC-11, TC-18, TC-19 | TC-01, TC-08, TC-16, TC-20, TC-24 | TC-12 đến TC-15, TC-17, TC-23, TC-25 |

Nếu nhóm có thành viên thứ 4 (không viết mã), xem mục 8.

---

## 4. Việc của từng người

### 4.1 Người A: lõi nghiệp vụ

| Mã | Công việc | Tham chiếu |
|---|---|---|
| A-01 | Viết migration cho 15 bảng, kiểu enum, các partial unique index (mỗi bàn một phiên chưa đóng, mỗi phiên một hoá đơn Chờ thanh toán, token còn hiệu lực), chỉ mục `(device_token, thoi_gian_gui)`; viết dữ liệu mẫu theo mục 2.3 của tài liệu kiểm thử. Người C duyệt phần bảng của mình | PA3 mục 4 |
| A-02 | API bàn và phiên: `GET /api/ban`, `POST /api/ban/{id}/mo`, `POST /api/phien/{id}/cap-ma-moi`, `POST /api/phien/vao`, `GET /api/phien/trang-thai`; sinh mã 6 chữ số, thu hồi mã và token khi cấp mã mới hoặc đóng phiên, khoá nhập sai mã 5 phút theo thiết bị | A2–A8, U002, U003 |
| A-03 | API gửi đơn: `POST /api/don`, `GET /api/phien/don`; chống gửi trùng bằng `ma_yeu_cau`, giới hạn 20 món/đơn, ghi chú 200 ký tự, 5 đơn/phút/thiết bị, lưu `don_gia_luc_dat`, trả 409 kèm giá mới khi giá đổi, 422 khi món Hết hoặc Ẩn, 403 khi phiên không còn Đang phục vụ | B3–B7, U004, U005 |
| A-04 | API bếp: `GET /api/bep/mon`, đổi trạng thái món Chờ → Đang làm → Xong, hoàn tác Xong trong 10 phút, huỷ món Chờ kèm lý do, đổi tình trạng Còn/Hết kèm danh sách món đang Chờ | C1–C5, U008, U009 |
| A-05 | API thanh toán: `tam-tinh`, `chot`, các API `hoa-don` (hình thức, đã chuyển khoản, đọc), `xac-nhan`, `mo-lai` (cảnh báo khi khách đã báo chuyển khoản); sinh dữ liệu QR VietQR từ tài khoản snapshot; chạy trong một giao dịch CSDL | D1–D9, U010, U011, N4 |
| A-06 | Máy chủ Socket.IO: xác thực kết nối và vào phòng (`phien:{ma_phien}`, `bep`, `thu_ngan`), các sự kiện `don:moi`, `mon:doi_trang_thai`, `mon:het`, `ban:doi_trang_thai`, `hoa_don:cap_nhat`, `phien:thu_hoi`; khi đóng phiên phát `hoa_don:cap_nhat` trước rồi mới `phien:thu_hoi`; cập nhật trong 3 giây | PA3 mục 6.4, N1 |
| A-07 | Giao diện bếp M08: hai tab Đang xử lý và Vừa xong, nhãn Mới, đổi trạng thái, hoàn tác, huỷ món, bật/tắt Hết–Còn | U008, C1–C4 |
| A-08 | Giao diện thu ngân M09 (danh sách bàn, mở bàn, cấp mã mới) và M10 (hai chế độ: Đơn của bàn và Hoá đơn của bàn; xác nhận, đổi hình thức, mở lại phiên với cảnh báo) | U002, U009, U011 |
| A-09 | Viết kiểm thử tự động cho API của mình; chạy TC-02 đến TC-07, TC-09 đến TC-11, TC-18, TC-19 | Tài liệu kiểm thử |

**Hoàn thành khi:** luồng mở bàn → khách gọi món → bếp làm → chốt → thu ngân xác nhận → bàn về Trống chạy hết từ đầu đến cuối, không còn trạng thái dở dang khi xác nhận hai lần cùng lúc.

### 4.2 Người B: phía khách và AI

| Mã | Công việc | Tham chiếu |
|---|---|---|
| B-01 | Cấp `device_token` ở lần truy cập đầu (cookie HttpOnly, `SameSite=Lax`, bảng `THIET_BI`); kiểm tra `Origin` ở thao tác ghi của khách | A7, N3, N10 |
| B-02 | `GET /api/menu` (món Hiện, món Hết hiển thị mờ, thiếu tiếng Anh thì dùng tiếng Việt) và `PUT /api/thiet-bi/ngon-ngu` | B1, B2, B8, N8 |
| B-03 | Khung giao diện khách, mobile-first từ 360 px, không cần đăng ký hay cài ứng dụng; chạy trên Chrome và Safari | N6, N7 |
| B-04 | M01 Thực đơn (danh mục, thẻ vị, mức cay, đổi VI/EN), M02 Nhập mã vào bàn (hiển thị số lần còn lại, thời gian khoá), M03 Giỏ hàng và ghi chú (kiểm tra giá, hiện giá mới và chờ khách gửi lại khi 409) | U001, U003, U004, B3, B4 |
| B-05 | M06 Đơn của bàn (trạng thái từng món theo thời gian thực, món huỷ kèm lý do) và M07 Thanh toán (chọn hình thức, hiển thị QR, nút "Tôi đã chuyển khoản", lời cảm ơn khi hoá đơn Đã thanh toán) | U005, U010, D1–D5 |
| B-06 | Chuỗi giao diện VI/EN tách khỏi mã nguồn, thẻ vị và mức cay lấy nhãn từ chuỗi giao diện | N8 |
| B-07 | Client thời gian thực: vào phòng phiên, tự tải lại dữ liệu bằng API khi kết nối lại | N5, N1 |
| B-08 | Mô-đun AI phía server: `POST /api/ai/goi-y`, `POST /api/ai/hoi-dap`; không tin mã món do AI trả mà lọc lại (tồn tại, đang bán, đúng chế độ ăn, trong ngân sách, tối đa 5 món); câu trả lời cố định về dị ứng; giới hạn 300 ký tự; hết thời gian 10 giây thì dùng gợi ý dự phòng theo thẻ vị; đếm 20 lượt/24 giờ bằng `LUOT_HOI_AI` và đếm IP tạm trong bộ nhớ | F1–F9, N2, N10 |
| B-09 | M04 Gợi ý món bằng AI và M05 Hỏi đáp về món (thông báo lỗi thân thiện, vẫn gọi món được khi AI lỗi) | U006, U007 |
| B-10 | Mock dịch vụ AI để kiểm thử (trả dữ liệu bất hợp lệ, lỗi, timeout) | TC-08 |
| B-11 | Chạy TC-01, TC-08, TC-16, TC-20, TC-24 | Tài liệu kiểm thử |

**Hoàn thành khi:** khách quét QR, xem menu hai ngôn ngữ, vào bàn, gọi món, theo dõi trạng thái và thanh toán được trên điện thoại 360 px; AI lỗi thì luồng gọi món không bị ảnh hưởng.

### 4.3 Người C: xác thực, quản lý và triển khai

| Mã | Công việc | Tham chiếu |
|---|---|---|
| C-01 | Xác thực nhân viên: `dang-nhap`, `dang-xuat`, `doi-mat-khau`; bảng `PHIEN_DANG_NHAP` (mã phiên ngẫu nhiên trong cookie HttpOnly, hết hạn sau 8 giờ không thao tác), tạm khoá khi sai mật khẩu liên tiếp, cờ bắt đổi mật khẩu | U014, E6 |
| C-02 | Middleware phân quyền theo vai trò (bếp, thu ngân, quản lý); kiểm tra trạng thái tài khoản ở mọi yêu cầu để khoá có hiệu lực ngay; chống CSRF; **giao middleware cho Người A trong tuần đầu** để A dùng cho API của mình | E7, N3 |
| C-03 | Quản lý món: danh sách, tìm kiếm, thêm/sửa, ẩn/hiện, xoá hẳn nếu chưa từng nằm trong đơn, thẻ vị, mức cay, chế độ ăn, `POST /api/quan-ly/anh` | U012, E1, E2 |
| C-04 | Quản lý danh mục (tên VI/EN, không xoá khi còn món) | E8 |
| C-05 | Quản lý bàn: thêm, sửa, xoá hoặc chuyển Ngừng sử dụng, sinh và tải mã QR, tạo lại QR chỉ khi bàn Trống; quản lý tài khoản nhận tiền | U013, A1, A2, E3, E4 |
| C-06 | Quản lý nhân viên: tạo, khoá, mở khoá, đổi vai trò, đặt lại mật khẩu | U015, E5 |
| C-07 | Giao diện M13 Đăng nhập; M11 Thêm hoặc sửa món (chế độ danh sách và chế độ form); M12 Bàn, QR, tài khoản nhận tiền; M14 Tài khoản nhân viên; nút Đăng xuất dùng chung cho nhân viên | PA3 mục 5 |
| C-08 | Hạ tầng: cấu hình môi trường, chạy server như dịch vụ Windows, reverse proxy HTTPS, ghi log lỗi, sao lưu CSDL định kỳ, hướng dẫn cài đặt | N9, N3, N5 |
| C-09 | Thiết lập CI (lint, kiểm thử) cho kho mã | |
| C-10 | Chạy TC-12 đến TC-15, TC-17, TC-23, TC-25 | Tài liệu kiểm thử |

**Hoàn thành khi:** quản lý thiết lập được toàn bộ quán (món, danh mục, bàn, QR, tài khoản nhận tiền, nhân viên) và hệ thống chạy ổn định như một dịch vụ trên Windows Server.

---

## 5. Lộ trình theo giai đoạn

Mỗi giai đoạn khoảng một tuần; nhóm co giãn theo thời gian thực tế.

| Giai đoạn | Mục tiêu | Người A | Người B | Người C |
|---|---|---|---|---|
| **G0 Khởi tạo** (cả nhóm) | Kho mã, quy ước, hợp đồng API, dữ liệu mẫu | A-01; viết đặc tả OpenAPI từ PA3 mục 6 | Khung giao diện khách, mock API cho khách | C-02 (khung xác thực), C-09; mock API cho nhân viên |
| **G1 Vào bàn và gọi món** | Khách vào được bàn và gửi đơn | A-02, A-03 | B-01, B-02, B-03, B-04 | C-01, C-02 hoàn chỉnh, M13 |
| **G2 Bếp, quản lý thực đơn** | Bếp nhận đơn, quản lý nhập món | A-04, A-06, A-07 | B-05 (phần M06), B-07 | C-03, C-04, M11 |
| **G3 Thanh toán** | Chốt đơn, QR, xác nhận, mở lại phiên | A-05, A-08 | B-05 (phần M07), B-06 | C-05, C-06, M12, M14 |
| **G4 AI và hoàn thiện** | AI, đa ngôn ngữ, giới hạn, bảo mật | Hoàn thiện giới hạn B4, khoá A6, giao dịch N4 | B-08, B-09, B-10 | C-08 (dịch vụ, HTTPS, log, sao lưu) |
| **G5 Kiểm thử và bàn giao** | Chạy tài liệu kiểm thử, sửa lỗi, triển khai, demo | A-09 | B-11 | C-10; cả nhóm sửa lỗi, tổng duyệt, demo |

Cột mốc có thể trình diễn:
- Cuối G1: khách vào bàn và gửi đơn, đơn nằm trong CSDL.
- Cuối G2: bếp nhận đơn thời gian thực, quản lý thêm món có ảnh.
- Cuối G3: luồng từ mở bàn đến đóng bàn chạy trọn vẹn.
- Cuối G5: bản chạy trên Windows Server và bảng kết quả kiểm thử thật.

---

## 6. Điểm phụ thuộc giữa các người

| Ai cần | Từ ai | Cái gì | Khi nào |
|---|---|---|---|
| Người A, B | Người C | Middleware xác thực và phân quyền (C-02) | Đầu G1 |
| Người B, C | Người A | Migration và dữ liệu mẫu (A-01) | G0 |
| Người B | Người A | `POST /api/phien/vao`, `POST /api/don`, sự kiện Socket.IO | G1 đến G2 |
| Người B | Người A | API `hoa-don` và dữ liệu QR VietQR (A-05) | G3 |
| Người B | Người C | Dữ liệu món, danh mục, thẻ vị trong CSDL (C-03, C-04) | G2 |
| Người A | Người C | Tài khoản nhận tiền (C-05) để sinh QR và snapshot vào hoá đơn | G3 |
| Cả nhóm | Người A | Bản đặc tả OpenAPI và mock | G0 |

Cách giảm chờ đợi: người cần API chưa xong dùng mock theo đúng bảng PA3 mục 6; người làm backend cập nhật mock khi hợp đồng đổi.

---

## 7. Quy ước làm việc và định nghĩa "Hoàn thành"

**Git**
- Nhánh `main` luôn chạy được; làm trên `feature/<mã-việc>` (ví dụ `feature/A-03-gui-don`), gộp vào `develop` qua Pull Request.
- Mỗi Pull Request: mô tả việc, mã yêu cầu hoặc use case liên quan, ảnh chụp nếu có giao diện, người duyệt khác người viết.

**Thay đổi API hoặc dữ liệu**
- Sửa PA3 (mục 6 hoặc 4) trước, báo cả nhóm, rồi mới sửa code; thay đổi bảng CSDL đi qua migration mới, không sửa migration cũ.

**Một việc được coi là xong khi**
1. Chạy đúng yêu cầu PA2 liên quan.
2. Có kiểm thử tự động hoặc đã chạy thủ công các test case liên quan.
3. Không có lỗi ESLint, đã được một người khác duyệt.
4. Đã cập nhật tài liệu nếu hành vi khác với PA3.

**Bảo mật và dữ liệu thật**
- Không đưa mật khẩu, API key hay dữ liệu thật vào Git; dùng tệp `.env` và tệp mẫu `.env.example`.
- Dữ liệu thử nghiệm tách khỏi dữ liệu thật; không dùng giao dịch ngân hàng thật khi kiểm thử.

---

## 8. Việc chung và thành viên thứ 4

Việc cả nhóm cùng làm: viết README hướng dẫn cài đặt và chạy, họp ngắn đầu mỗi giai đoạn, tổng duyệt và demo.

Nếu nhóm còn một thành viên không viết mã, giao các việc sau để ba người trên tập trung viết mã:
- Chạy kiểm thử theo tài liệu kiểm thử và điền **Actual Output** và **Result** bằng kết quả thật; ghi lỗi theo mẫu ở mục 5 của tài liệu kiểm thử.
- Soạn nội dung dữ liệu thật: tên món, mô tả, nguyên liệu bằng cả tiếng Việt và tiếng Anh, ảnh món.
- Cập nhật PA3 khi API đổi, viết hướng dẫn sử dụng và kịch bản demo.

---

## 9. Bảng ghi người phụ trách

| Vai | Họ tên | Việc chính |
|---|---|---|
| Người A (nhóm trưởng + phối hợp) | Bùi Tấn Kiên, Nguyễn Dương Hoàng Phi | Lõi nghiệp vụ: bàn, phiên, đơn, bếp, thanh toán, realtime (+ backend AI phối hợp) |
| Người B | Nguyễn Hoàng Kỳ Anh | Phía khách (M01–M07), đa ngôn ngữ VI/EN, giao diện AI |
| Người C | Nguyễn Minh Hoàng | Xác thực, phân quyền, quản lý (M11–M14), CI, triển khai Windows Server |

---

## 10. Rủi ro chính và cách giảm

| Rủi ro | Hậu quả | Cách giảm |
|---|---|---|
| Hai người cùng thanh toán, cùng gửi đơn sát nhau | Dữ liệu sai hoặc trùng | Giao dịch CSDL, `ma_yeu_cau`, partial unique index; có kiểm thử TC-10 |
| Dịch vụ AI chậm, lỗi hoặc trả dữ liệu lạ | Khách không gọi được món | Hết thời gian 10 giây, lọc lại ở server, gợi ý dự phòng, mock để kiểm thử |
| Realtime mất kết nối | Bếp hoặc khách thấy dữ liệu cũ | Tự tải lại bằng API khi kết nối lại (N5) |
| Người A quá tải | Chậm toàn luồng chính | Chuyển A-09 hoặc phần giao diện bếp (A-07) sang người rảnh trước; ưu tiên G1–G3 |
| API đổi giữa chừng | Giao diện và backend lệch | Sửa PA3 mục 6 trước khi đổi code, mock được cập nhật cùng lúc |
| Chưa có môi trường Windows Server sớm | Phát hiện lỗi triển khai quá muộn | Người C dựng môi trường thử ở G2, không để đến G5 |
