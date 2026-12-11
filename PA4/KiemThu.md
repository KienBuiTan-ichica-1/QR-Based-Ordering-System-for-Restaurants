# TÀI LIỆU KIỂM THỬ PHẦN MỀM

**Dự án:** Hệ thống quản lý bàn, gọi món bằng QR và tư vấn món ăn bằng AI  
**Môn:** Nhập môn Công nghệ phần mềm  
**Phiên bản:** 1.0  
**Cơ sở:** PA1 – Project Proposal; PA2 – Analysis Report; PA3 – Tài liệu thiết kế

## 1. Bảng đánh giá thành viên

| MSSV | Họ tên | % đóng góp (tối đa 100%) | Chữ ký |
|---|---|---:|---|
| 24120349 | Bùi Tấn Kiên | 100% | Kiên |
| 24120258 | Nguyễn Hoàng Kỳ Anh | 100% | Anh |
| 24120407 | Nguyễn Dương Hoàng Phi | 100% | Phi |
| 24120314 | Nguyễn Minh Hoàng | 100% | Hoàng |

## 2. Kế hoạch kiểm thử

### 2.1 Mục tiêu và phạm vi

Xác nhận các luồng nghiệp vụ chính, quy tắc phân quyền, tính đúng đắn của dữ liệu và khả năng phục hồi khi dịch vụ AI hoặc kết nối thời gian thực gặp lỗi. Kiểm thử dựa trên yêu cầu A1–A8, B1–B8, C1–C5, D1–D9, E1–E8, F1–F9 và N1–N8 trong PA2; API, trạng thái dữ liệu và giao diện tham chiếu PA3.

Trong phạm vi: thực đơn và đa ngôn ngữ; mở bàn, mã truy cập và phiên; gọi món; bếp; huỷ món; AI; chốt đơn, thanh toán và đóng bàn; quản lý thực đơn/bàn/tài khoản; xác thực và phân quyền; cập nhật thời gian thực. Không kiểm thử tích hợp đối soát ngân hàng, quản lý kho, đặt bàn, giao hàng hoặc ứng dụng di động riêng vì các chức năng này ngoài phạm vi PA1–PA2.

### 2.2 Chiến lược và loại kiểm thử

- **Kiểm thử chức năng:** chạy các kịch bản hộp đen theo use case và yêu cầu nghiệp vụ.
- **Kiểm thử biên và âm:** dữ liệu thiếu/sai, giới hạn ký tự/số lượng, trạng thái không hợp lệ, thao tác lặp và quyền không phù hợp.
- **Kiểm thử tích hợp:** kiểm tra luồng giao diện–API–PostgreSQL; sự kiện Socket.IO; QR VietQR; AI và phương án dự phòng.
- **Kiểm thử hồi quy:** chạy lại các ca liên quan sau khi sửa lỗi, đặc biệt các luồng gọi món, tính tiền, phân quyền và đóng phiên.
- **Kiểm thử phi chức năng có mục tiêu:** đo phản hồi trong điều kiện N1 (tối đa 10 bàn đồng thời, mục tiêu dưới 3 giây) và kiểm tra fallback AI sau 10 giây theo N2/F8.

### 2.3 Môi trường và dữ liệu kiểm thử

| Thành phần | Cấu hình kiểm thử |
|---|---|
| Trình duyệt khách | Chrome và Safari phiên bản hiện hành trên điện thoại; kiểm tra giao diện responsive |
| Trình duyệt nhân viên | Chrome trên máy tính hoặc máy tính bảng |
| Backend/CSDL | Node.js (Express), PostgreSQL; dữ liệu thử nghiệm được khởi tạo độc lập, có thể làm sạch sau lượt chạy |
| Thời gian thực | Socket.IO; kiểm tra hai trình duyệt/thiết bị cùng phiên |
| Dịch vụ ngoài | Môi trường sandbox hoặc mock cho LLM và VietQR; không dùng giao dịch ngân hàng thật |
| Tài khoản | `bep01` (Bếp), `thungan01` (Thu ngân), `quanly01` (Quản lý); mật khẩu thử nghiệm theo cấu hình môi trường |
| Dữ liệu mẫu | Bàn 05 Trống; món Bún bò Huế 45.000đ (Còn, Hiện); Gỏi cuốn 30.000đ (Còn, Hiện); Cơm sườn 50.000đ (Hết); món Ẩn không xuất hiện trên menu |

Không ghi mật khẩu thật, API key hoặc dữ liệu khách hàng thật vào báo cáo. Mỗi lượt chạy cần ghi mã build, ngày giờ, trình duyệt, người thực hiện và dữ liệu khởi tạo.

### 2.4 Điều kiện bắt đầu, kết thúc và xử lý lỗi

**Bắt đầu khi:** bản build triển khai được trên môi trường kiểm thử; schema và dữ liệu mẫu đã nạp; tài khoản theo vai trò hoạt động; cấu hình VietQR/LLM được mock hoặc sandbox; log backend và trình duyệt có thể xem.

**Kết thúc khi:** tất cả ca kiểm thử ưu tiên cao đã chạy; mỗi lỗi có mã, mức độ, bước tái hiện và bằng chứng; lỗi nghiêm trọng/cao đã được xử lý hoặc được ghi nhận rõ là còn tồn tại; các ca bị ảnh hưởng đã chạy hồi quy.

Lỗi được ghi nhận với: ID, build/môi trường, mức độ (Critical/High/Medium/Low), điều kiện, bước tái hiện, kết quả mong đợi, kết quả thực tế, ảnh/log và trạng thái. Ca kiểm thử chỉ được đánh dấu **Passed** hoặc **Failed** sau khi thực hiện; trước đó dùng **Chưa chạy**. Ca bị chặn bởi môi trường ghi **Blocked** kèm lý do.

## 3. Danh sách test case

| ID | Tên test case | Đối tượng / use case | Ý nghĩa | Ưu tiên |
|---|---|---|---|---|
| TC-01 | Xem menu, ẩn món và đổi ngôn ngữ | Menu; U001, B1, B2, B8 | Nội dung đúng, món Ẩn không lộ, món Hết không chọn được, fallback tiếng Việt hoạt động | Cao |
| TC-02 | Mở bàn và vào bàn bằng mã hợp lệ | Phiên bàn; U002, U003, A3, A7 | Sinh mã 6 chữ số và cấp quyền gọi món cho đúng phiên | Cao |
| TC-03 | Sai mã 5 lần và khoá thử trong 5 phút | Bảo vệ mã; U003, A6 | Chặn dò mã; thời gian khoá đúng | Cao |
| TC-04 | Gửi đơn hợp lệ, ghi chú và chống gửi trùng | Giỏ hàng/API đơn; U004, B3–B6 | Lưu snapshot giá, ghi chú; idempotency không tạo đơn trùng | Cao |
| TC-05 | Từ chối đơn khi giá đổi hoặc món không bán | API đơn; U004, B4 | Không tạo đơn khi giá đã đổi, món Hết/Ẩn hoặc phiên không hợp lệ | Cao |
| TC-06 | Nhận đơn và cập nhật trạng thái bếp theo thời gian thực | Bếp/khách; U005, U008, B7, C1–C3 | Đúng thứ tự, ghi chú, trạng thái và cập nhật tức thời | Cao |
| TC-07 | Huỷ món Chờ và từ chối huỷ món đang làm | Bếp/thu ngân; U009, C5 | Chỉ huỷ món Chờ; ghi lý do, người huỷ; không tính tiền món huỷ | Cao |
| TC-08 | AI lọc gợi ý và dùng phương án dự phòng | AI; U006, F1–F4, F8 | Chỉ trả món hợp lệ; fallback vẫn cho gọi món khi AI lỗi/quá thời gian | Cao |
| TC-09 | Chốt đơn, tính tổng và tạo QR chuyển khoản | Thanh toán; U010, D1–D5, D9 | Tổng theo giá lúc đặt, loại món huỷ, QR đúng thông tin và không nhận đơn mới | Cao |
| TC-10 | Thu ngân xác nhận thanh toán và đóng phiên | Thu ngân; U011, D6–D7, A8 | Đóng bàn nguyên tử, thu hồi mã/token, lưu người xác nhận | Cao |
| TC-11 | Mở lại phiên trước khi xác nhận thanh toán | Thu ngân; U011, D8 | Hoá đơn cũ bị huỷ, phiên hoạt động lại; cảnh báo khi khách báo chuyển khoản | Cao |
| TC-12 | Phân quyền API theo vai trò | Nhân viên; U014, E7 | Backend từ chối truy cập trái vai trò, kể cả gọi API trực tiếp | Cao |
| TC-13 | Quản lý món và bảo toàn lịch sử đơn | Quản lý; U012, E1–E2 | Sửa/ẩn món đã bán thay vì xoá; kiểm tra song ngữ và dữ liệu | Trung bình |
| TC-14 | Quản lý bàn, QR và tài khoản nhận tiền | Quản lý; U013, E3–E4 | Không xoá bàn đang hoạt động; snapshot tài khoản không đổi hoá đơn cũ | Trung bình |
| TC-15 | Quản lý nhân viên và khoá đăng nhập sai | Nhân viên; U014–U015, E5–E6 | Khoá/mở khoá, đặt lại mật khẩu, giới hạn đăng nhập sai | Trung bình |
| TC-16 | Giới hạn đầu vào và chống thao tác vượt ngưỡng | API; B3–B4, F5, F9 | Kiểm tra ghi chú 200 ký tự, 20 món/đơn, 5 đơn/phút, AI 20 lượt/ngày | Trung bình |
| TC-17 | Kiểm tra bảo mật cookie, phiên và đầu vào | API/bảo mật; N3, A7, E6–E7 | CSRF/Origin, token hết hiệu lực, kiểm tra dữ liệu và quyền ở backend | Cao |
| TC-18 | Khôi phục trạng thái sau mất WebSocket | Realtime; U005, U008, N5 | Tải lại dữ liệu chuẩn từ API/CSDL sau khi kết nối lại | Trung bình |
| TC-19 | Đo phản hồi với tối đa 10 bàn đồng thời | Hiệu năng; N1 | Đo menu, mở bàn, gửi đơn, QR và sự kiện realtime theo ngưỡng 3 giây | Trung bình |
| TC-20 | AI chỉ trả lời trong phạm vi món và xử lý dị ứng | Hỏi đáp; U007, F5–F7 | Từ chối ngoài menu, trả lời cố định về dị ứng, đúng ngôn ngữ | Cao |

## 4. Đặc tả các test case quan trọng

Các ca dưới đây mô tả kết quả mong đợi; cột **Actual Output** và **Result** được để chờ chạy trên bản build thực tế, không giả định kết quả.

### TC-01 — Xem menu, ẩn món và đổi ngôn ngữ

| Trường | Nội dung |
|---|---|
| Related Use case | U001; yêu cầu A1, B1, B2, B8 |
| Context | Khách quét QR bàn 05. Có Bún bò Huế (Còn/Hiện), Cơm sườn (Hết/Hiện), món A (Ẩn), và một món chỉ có nội dung tiếng Việt. |
| Input Data | `lang=vi`, sau đó `lang=en`; mã bàn hợp lệ. |
| Expected Output | Menu nhóm theo danh mục; món Ẩn không xuất hiện; món Hết hiển thị trạng thái Hết và không thêm được vào giỏ; khi chọn EN, nội dung tiếng Anh hiện nếu có, món thiếu bản dịch dùng tiếng Việt; lựa chọn ngôn ngữ được ghi nhớ trên thiết bị. |
| Test steps | 1. Mở QR bàn 05 trên trình duyệt khách. 2. Kiểm tra danh sách, trạng thái và nút thêm món. 3. Đổi sang EN, tải lại trang. 4. Đối chiếu món thiếu bản dịch. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-02 — Mở bàn và vào bàn bằng mã hợp lệ

| Trường | Nội dung |
|---|---|
| Related Use case | U002, U003; yêu cầu A3, A5, A7 |
| Context | Thu ngân đã đăng nhập; bàn 05 đang Trống. Khách mở trang QR của bàn. |
| Input Data | Thu ngân mở bàn 05; mã hệ thống sinh 6 chữ số; khách nhập đúng mã. |
| Expected Output | Bàn chuyển sang Đang phục vụ; có đúng một phiên mở và mã 6 chữ số; khách vào thành công, thiết bị nhận token hợp lệ và có thể gửi đơn. Mở bàn lần nữa khi bàn đang bận bị từ chối. |
| Test steps | 1. Mở bàn 05 từ giao diện thu ngân. 2. Ghi nhận mã được cấp. 3. Nhập mã trên thiết bị khách và xác nhận. 4. Thử mở bàn 05 lần nữa. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-03 — Khoá nhập mã sau 5 lần sai

| Trường | Nội dung |
|---|---|
| Related Use case | U003; yêu cầu A6 |
| Context | Bàn 05 có phiên mở và mã hợp lệ; thiết bị khách chưa bị khoá trước đó. |
| Input Data | Nhập sai mã 5 lần liên tiếp; lần tiếp theo nhập mã đúng trong thời gian khoá; thử lại sau khi đủ 5 phút. |
| Expected Output | Năm lần đầu bị từ chối và thông báo số lần còn lại phù hợp; sau lần sai thứ năm, thiết bị bị khoá 5 phút và không thể vào phiên kể cả nhập mã đúng; sau hết hạn, nhập mã đúng thành công. Việc khoá tính theo thiết bị như yêu cầu A6. |
| Test steps | 1. Gửi năm lần yêu cầu vào bàn với mã sai. 2. Ghi mã HTTP, nội dung phản hồi và thời điểm khoá. 3. Gửi lại mã đúng khi đang khoá. 4. Dùng đồng hồ kiểm thử/mock time hoặc chờ hết hạn rồi thử lại. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-04 — Gửi đơn hợp lệ, lưu ghi chú/giá và chống gửi trùng

| Trường | Nội dung |
|---|---|
| Related Use case | U004; yêu cầu B3–B6, N4 |
| Context | Bàn 05 Đang phục vụ; thiết bị đã vào phiên; Bún bò Huế giá 45.000đ đang Còn và Hiện. |
| Input Data | `ma_yeu_cau=REQ-001`; Bún bò Huế số lượng 2, ghi chú “ít cay, không hành”, giá khách thấy 45.000đ. Gửi lại nguyên payload với cùng mã yêu cầu. |
| Expected Output | Lần đầu tạo một đơn; lưu số lượng, ghi chú và giá snapshot 45.000đ/món; phản hồi chứa đơn đã tạo. Lần gửi lại trả về đơn cũ, không sinh đơn hoặc dòng món trùng. Ghi chú 201 ký tự bị từ chối với lỗi dữ liệu hợp lệ (400 theo quy ước API). |
| Test steps | 1. Gửi đơn hợp lệ. 2. Kiểm tra phản hồi và dữ liệu CSDL. 3. Gửi lại payload cùng `ma_yeu_cau`. 4. Đối chiếu số đơn và tổng dòng món. 5. Thử ghi chú dài 201 ký tự. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-05 — Từ chối đơn khi giá đổi hoặc món không còn bán

| Trường | Nội dung |
|---|---|
| Related Use case | U004; yêu cầu B2, B4 |
| Context | Thiết bị đã vào phiên Đang phục vụ. Khách thêm món vào giỏ ở giá cũ; trước khi gửi, quản lý đổi giá hoặc bếp báo món Hết. |
| Input Data | Một request gửi đơn với `gia_khach_thay` cũ; tiếp theo thử món Hết, món Ẩn và phiên đã Đã chốt. |
| Expected Output | Nếu giá đổi: trả 409 kèm giá mới, không tạo đơn; khách phải xác nhận giá mới và gửi lại. Món Hết/Ẩn hoặc phiên không còn Đang phục vụ không tạo đơn, trả lỗi nghiệp vụ/quyền tương ứng theo quy ước PA3. Không có dữ liệu dở dang trong CSDL. |
| Test steps | 1. Thêm món và ghi lại giá hiển thị. 2. Đổi giá trên tài khoản quản lý. 3. Gửi đơn với giá cũ, kiểm tra không phát sinh đơn. 4. Thử lần lượt món Hết, món Ẩn và phiên Đã chốt. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-06 — Đơn và trạng thái món cập nhật realtime ở bếp/khách

| Trường | Nội dung |
|---|---|
| Related Use case | U005, U008; yêu cầu C1–C3, B7, N1 |
| Context | Có một trình duyệt khách đã vào bàn 05 và một trình duyệt bếp đã đăng nhập. |
| Input Data | Khách gửi đơn Bún bò Huế x1, ghi chú “ÍT CAY, KHÔNG HÀNH”. Bếp chuyển Chờ → Đang làm → Xong rồi hoàn tác Xong → Đang làm trong 10 phút. |
| Expected Output | Đơn hiện trên màn hình bếp không tải lại, theo thứ tự gửi, có đúng bàn/số lượng/ghi chú và nhãn Mới; thay đổi trạng thái hiển thị cho khách trong tối đa 3 giây; chỉ cho phép chuyển trạng thái hợp lệ; món Xong có thể hoàn tác trong 10 phút và xuất hiện mục Vừa xong theo thiết kế. |
| Test steps | 1. Mở hai phiên trình duyệt. 2. Gửi đơn từ khách và bấm giờ đến khi bếp thấy đơn. 3. Kiểm tra thứ tự và ghi chú. 4. Đổi từng trạng thái, quan sát màn hình khách. 5. Hoàn tác trong 10 phút. |
| Actual Output | Chưa chạy — ghi thời gian và trạng thái quan sát được. |
| Result | Chưa chạy |

### TC-07 — Huỷ món Chờ, từ chối huỷ món Đang làm

| Trường | Nội dung |
|---|---|
| Related Use case | U009; yêu cầu C5, D3 |
| Context | Bàn có một món Chờ và một món Đang làm; tài khoản bếp hoặc thu ngân đăng nhập. |
| Input Data | Huỷ món Chờ với lý do “Hết nguyên liệu”; tiếp đó thử huỷ món Đang làm. |
| Expected Output | Món Chờ chuyển Huỷ; lưu người huỷ, lý do, thời điểm; khách thấy cập nhật; món huỷ không tính vào tạm tính/hoá đơn. Món Đang làm không bị huỷ, trả xung đột trạng thái (409). |
| Test steps | 1. Huỷ món Chờ với lý do hợp lệ. 2. Kiểm tra trạng thái, audit fields, sự kiện và tạm tính. 3. Thử huỷ món Đang làm. 4. Đối chiếu phản hồi và dữ liệu không đổi. |
| Actual Output | Chưa chạy — ghi nhận khi kiểm thử. |
| Result | Chưa chạy |

### TC-08 — Lọc gợi ý AI và fallback khi dịch vụ lỗi

| Trường | Nội dung |
|---|---|
| Related Use case | U006; yêu cầu F1–F4, F8, N2 |
| Context | Menu có món Còn/Hiện và món Hết/Ẩn; một số món không phù hợp chế độ ăn hoặc vượt ngân sách. Dịch vụ AI có thể cấu hình trả dữ liệu bất hợp lệ, lỗi hoặc timeout. |
| Input Data | Khẩu vị cay/chua; chế độ ăn chay; ngân sách 50.000đ. Mock AI trả cả mã món không tồn tại, món Hết, món không chay, giá cao hơn ngân sách và hơn 5 kết quả; lần lượt giả lập HTTP lỗi và timeout trên 10 giây. |
| Expected Output | Backend chỉ giữ tối đa 5 món tồn tại, đang bán, phù hợp chế độ ăn và ngân sách; không tin cậy trực tiếp mã do AI trả. Khi AI lỗi/timeout, trả gợi ý dự phòng theo thẻ vị/chế độ ăn/ngân sách kèm cờ fallback; khách vẫn gọi món và thanh toán bình thường. Có lưu ý AI không thay thế thông tin dị ứng. |
| Test steps | 1. Gửi yêu cầu gợi ý với dữ liệu trên. 2. Kiểm tra danh sách kết quả với menu và quy tắc lọc. 3. Lặp lại với mock lỗi và timeout. 4. Thêm một gợi ý hợp lệ vào giỏ rồi hoàn tất luồng gọi món. |
| Actual Output | Chưa chạy — ghi provider/mock, thời gian phản hồi và danh sách nhận được. |
| Result | Chưa chạy |

### TC-09 — Chốt đơn, tính tiền và QR chuyển khoản

| Trường | Nội dung |
|---|---|
| Related Use case | U010; yêu cầu D1–D5, D9 |
| Context | Phiên có Bún bò Huế x2 ở giá snapshot 45.000đ, Gỏi cuốn x1 ở giá 30.000đ và một món đã Huỷ; sau khi đặt, giá menu Bún bò được đổi. Tài khoản nhận tiền sandbox đã cấu hình. |
| Input Data | Tổng phải thu 120.000đ; khách xác nhận cảnh báo chốt đơn, chọn Chuyển khoản. Sau đó thử gửi đơn mới và bấm “Tôi đã chuyển khoản”. |
| Expected Output | Tổng bằng 2×45.000 + 30.000 = 120.000đ, không gồm món Huỷ và không đổi theo giá menu mới. Tạo một hoá đơn Chờ thanh toán, phiên Đã chốt, bàn Chờ thanh toán; QR chứa tài khoản snapshot, số tiền 120.000đ và mã hoá đơn. Gửi đơn mới bị từ chối; báo đã chuyển khoản chỉ gắn cờ, không tự thanh toán/đóng bàn. |
| Test steps | 1. Chuẩn bị các món và trạng thái nêu trên. 2. Chốt đơn, kiểm tra cảnh báo và xác nhận. 3. Đối chiếu hoá đơn/QR với dữ liệu snapshot. 4. Thử gửi đơn mới. 5. Báo đã chuyển khoản và xác nhận bàn vẫn chờ thu ngân. |
| Actual Output | Chưa chạy — ghi số hoá đơn, tổng và dữ liệu QR đã che thông tin nhạy cảm. |
| Result | Chưa chạy |

### TC-10 — Xác nhận thanh toán, đóng phiên và thu hồi quyền

| Trường | Nội dung |
|---|---|
| Related Use case | U011; yêu cầu D6–D7, A8, N4 |
| Context | Hoá đơn bàn 05 đang Chờ thanh toán; thu ngân đã đăng nhập; khách còn cookie/token phiên. |
| Input Data | Thu ngân xác nhận đã nhận đủ tiền; đồng thời (trong kiểm thử đồng thời) gửi hai yêu cầu xác nhận hoá đơn hoặc gửi yêu cầu gọi món sát thời điểm đóng phiên. |
| Expected Output | Chỉ một xác nhận thành công; hoá đơn lưu Đã thanh toán, người xác nhận, hình thức và thời điểm; phiên Đã đóng, bàn Trống; mã truy cập và mọi token cũ bị thu hồi trong cùng giao dịch. Token cũ không thể gọi món hoặc tham gia realtime sau khi đóng. Không có trạng thái một phần (ví dụ bàn Trống nhưng hoá đơn chưa thanh toán). |
| Test steps | 1. Lưu token khách trước khi xác nhận. 2. Gửi xác nhận từ một hoặc hai client thu ngân. 3. Kiểm tra trạng thái hoá đơn, phiên, bàn và audit. 4. Dùng token cũ gọi đơn và thử kết nối lại Socket.IO. 5. Đối chiếu tính nhất quán dữ liệu. |
| Actual Output | Chưa chạy — ghi mã phản hồi của từng client và trạng thái cuối. |
| Result | Chưa chạy |

### TC-12 — Phân quyền API theo vai trò

| Trường | Nội dung |
|---|---|
| Related Use case | U014; yêu cầu E7 |
| Context | Ba tài khoản `quanly01` (quản lý), `thungan01` (thu ngân), `bep01` (bếp) đang ở trạng thái Mở trên PostgreSQL 16 (nhánh `develop`, commit `0b0ae86`). |
| Input Data | Gọi trực tiếp `GET /api/quan-ly/mon` bằng phiên `bep01`, `thungan01` và chưa đăng nhập; gọi `GET /api/bep/mon` và `GET /api/ban` bằng phiên `quanly01`; gọi `GET /api/quan-ly/thong-ke` bằng phiên `thungan01`. |
| Expected Output | Chưa đăng nhập trả `401`; gọi trái vai trò đều trả `403 FORBIDDEN` từ backend (quản lý không mặc nhiên có quyền bếp hay thu ngân). |
| Test steps | 1. Gọi `GET /api/quan-ly/mon` không có cookie. 2. Đăng nhập `bep01`, `thungan01` rồi gọi `/api/quan-ly/mon` và `/api/quan-ly/thong-ke`. 3. Đăng nhập `quanly01` rồi gọi `/api/bep/mon` và `/api/ban`. |
| Actual Output | `GET /api/quan-ly/mon` chưa đăng nhập trả `401`; `bep01` và `thungan01` gọi `/api/quan-ly/mon` trả `403`; `thungan01` gọi `/api/quan-ly/thong-ke` trả `403`; `quanly01` gọi `/api/bep/mon` và `/api/ban` đều trả `403`. (Chạy tự động qua `server/tests/part-c.test.ts`, 2026-12-10 14:42). |
| Result | **Passed** |

### TC-13 — Quản lý món, danh mục và bảo toàn lịch sử đơn

| Trường | Nội dung |
|---|---|
| Related Use case | U012; yêu cầu E1, E2, E8 |
| Context | `quanly01` đã đăng nhập; danh mục "Món chính" đang chứa món `Bún bò Huế` (mã 1) đã có bản ghi trong `MON_TRONG_DON`. |
| Input Data | Xoá danh mục đang còn món; tạo rồi xoá danh mục rỗng; tạo món thiếu tên tiếng Anh rồi xoá hẳn; xoá món mã 1 đã từng nằm trong đơn, sau đó chuyển món mã 1 sang `Ẩn`. |
| Expected Output | Xoá danh mục còn món trả `422`; xoá danh mục rỗng trả `200`; tạo món thiếu tên EN trả `201` kèm cảnh báo fallback VI và xoá hẳn được khi chưa vào đơn; xoá món đã vào đơn trả `409` gợi ý chuyển sang `Ẩn`; cập nhật `hien_thi = 'Ẩn'` trả `200`. |
| Test steps | 1. `DELETE /api/quan-ly/danh-muc/:id` với danh mục còn món và danh mục rỗng. 2. `POST /api/quan-ly/mon` (thiếu `ten_anh`) và `DELETE` ngay. 3. Chèn bản ghi đơn cho món #1, gọi `DELETE /api/quan-ly/mon/1` rồi `PATCH /api/quan-ly/mon/1/hien-thi`. |
| Actual Output | Xoá danh mục còn món trả `422 CATEGORY_HAS_DISHES`; xoá danh mục rỗng trả `200`; tạo món thiếu tên EN trả `201` có trường `canh_bao` và xoá hẳn trả `200`; xoá món #1 đã nằm trong đơn trả `409 DISH_IN_ORDER_HISTORY`; chuyển `hien_thi` sang `Ẩn` trả `200`. (Chạy tự động qua `server/tests/part-c.test.ts`, 2026-12-10 14:42). |
| Result | **Passed** |

### TC-14 — Quản lý bàn, QR và tài khoản nhận tiền

| Trường | Nội dung |
|---|---|
| Related Use case | U013; yêu cầu A1, A2, E3, E4 |
| Context | `quanly01` đã đăng nhập; kiểm thử các trạng thái bàn (`Trống`, `Đang phục vụ`, `da_co_hoa_don = true`) và form tài khoản nhận tiền. |
| Input Data | Tạo "Bàn 02" (Khu A); tải QR PNG; tạo lại QR khi `Trống`; đổi bàn sang `Đang phục vụ` rồi thử tạo lại QR và xoá; đặt `da_co_hoa_don = true` (bàn `Trống`) rồi xoá; gửi số tài khoản sai định dạng `"ABC-123"` và đúng định dạng `"0123456789"`. |
| Expected Output | Tải QR trả `200` (`image/png`); tạo lại QR khi `Trống` sinh `ma_qr` mới; bàn `Đang phục vụ` không cho tạo lại QR và không cho xoá (`409`); bàn đã có hoá đơn khi xoá chuyển `Ngừng sử dụng`; số tài khoản sai trả `400`, đúng lưu thành công với tên chủ viết hoa. |
| Test steps | 1. `POST /api/quan-ly/ban`, `GET /qr`, `POST /qr`. 2. Cập nhật bàn sang `Đang phục vụ` rồi thử `POST /qr` và `DELETE`. 3. Cập nhật `Trống` + `da_co_hoa_don = true` rồi `DELETE`. 4. `PUT /api/quan-ly/tai-khoan-nhan-tien` với dữ liệu sai và đúng. |
| Actual Output | `GET /qr` trả `200 image/png`; `POST /qr` khi `Trống` trả `200` với `ma_qr` mới khác mã cũ; khi `Đang phục vụ` cả `POST /qr` và `DELETE` đều trả `409`; khi `da_co_hoa_don = true`, `DELETE` trả `200` (`action: "deactivated"`, `trang_thai: "Ngừng sử dụng"`); số tài khoản `"ABC-123"` trả `400`, `"0123456789"` trả `200` (`ten_chu_tai_khoan: "QUAN AN NGON"`). (Chạy qua `server/tests/part-c.test.ts`, 2026-12-10 14:42). |
| Result | **Passed** |

### TC-15 — Quản lý nhân viên, khoá tức thì và khoá đăng nhập sai

| Trường | Nội dung |
|---|---|
| Related Use case | U014, U015; yêu cầu E5, E6 |
| Context | `quanly01` là tài khoản quản lý duy nhất ban đầu; `bep01` đang đăng nhập; `thungan01` ở trạng thái Mở. |
| Input Data | Thử khoá `quanly01`; khoá `bep01` đang có phiên hoạt động; tạo `quanly02` (`TempPass@123`), đăng nhập và thử gọi API trước/sau khi đổi mật khẩu; đăng nhập `thungan01` sai mật khẩu 5 lần liên tiếp rồi nhập đúng mật khẩu ở lần 6. |
| Expected Output | Chặn khoá quản lý cuối cùng (`409`); khoá `bep01` thu hồi phiên ngay lập tức; tài khoản mới có `can_doi_mat_khau = true` bị chặn `403` cho tới khi đổi mật khẩu; sai 5 lần trả `429` và từ chối cả mật khẩu đúng trong thời gian tạm khoá. |
| Test steps | 1. `PATCH /api/quan-ly/nhan-vien/1/khoa`. 2. Đăng nhập `bep01`, khoá `bep01`, gọi lại `GET /api/auth/me`. 3. `POST /api/quan-ly/nhan-vien` tạo `quanly02`, đăng nhập, gọi `/api/quan-ly/mon`, gọi `/api/auth/doi-mat-khau`, gọi lại `/api/quan-ly/mon`. 4. Gửi 5 lần mật khẩu sai + 1 lần đúng cho `thungan01`. |
| Actual Output | Khoá quản lý cuối trả `409 LAST_MANAGER_REQUIRED`; sau khi khoá `bep01`, phiên cũ gọi `/api/auth/me` bị văng `401` ngay; `quanly02` mới tạo có `can_doi_mat_khau: true`, bị chặn `403` cho đến khi đổi mật khẩu xong thì trả `200`; `thungan01` sai 4 lần trả `401`, lần 5 trả `429 LOGIN_TEMP_LOCKED`, lần 6 nhập đúng mật khẩu vẫn bị chặn `429`. (Chạy qua `server/tests/part-c.test.ts`, 2026-12-10 14:42). |
| Result | **Passed** |

### TC-17 — Kiểm tra bảo mật cookie, phiên và đầu vào (Phần nhân viên — C)

| Trường | Nội dung |
|---|---|
| Related Use case | U014; yêu cầu N3, E6–E7 *(phần `device_token`/Origin phía khách A7 thuộc Người B, chạy bổ sung khi ghép B-01)* |
| Context | Đăng nhập `quanly01` trên nhánh `develop`, commit `0b0ae86`. |
| Input Data | Kiểm tra cờ cookie `ma_session`; gửi `POST /api/quan-ly/danh-muc` thiếu và có header `X-CSRF-Token`; đặt `thoi_gian_het_han` của `PHIEN_DANG_NHAP` về quá khứ rồi gọi `GET /api/quan-ly/mon`. |
| Expected Output | Cookie `ma_session` có `HttpOnly` và `SameSite=Lax`; thao tác ghi thiếu `X-CSRF-Token` trả `403 CSRF_INVALID`; có token hợp lệ trả `201`; phiên quá hạn 8 giờ trả `401 SESSION_EXPIRED`. |
| Test steps | 1. Kiểm tra header `Set-Cookie` sau `POST /api/auth/dang-nhap`. 2. Gọi `POST /api/quan-ly/danh-muc` không có và có `X-CSRF-Token`. 3. Cập nhật `thoi_gian_het_han` quá hạn trong DB rồi gọi `GET /api/quan-ly/mon`. |
| Actual Output | Cookie `ma_session` có đủ `HttpOnly` và `SameSite=Lax`; POST thiếu `X-CSRF-Token` bị chặn `403 CSRF_INVALID`, có token trả `201`; phiên hết hạn trả `401 SESSION_EXPIRED`. *(Lưu ý: phần cookie `device_token` & kiểm tra `Origin` phía khách của TC-17 chưa chạy vì đang chờ Người B hoàn thành B-01)*. |
| Result | **Passed (phần nhân viên)** / *Chờ ghép B-01 cho phần khách* |

## 5. Mẫu ghi nhận kết quả chạy

| Trường | Giá trị |
|---|---|
| Test case ID |  |
| Build / commit |  |
| Ngày giờ, người thực hiện |  |
| Môi trường / trình duyệt |  |
| Kết quả thực tế |  |
| Kết luận | Passed / Failed / Blocked |
| Mã lỗi / liên kết bằng chứng |  |
| Ghi chú chạy lại |  |

### 5.1 Nhật ký chạy kiểm thử thực tế — Phần C (Nguyễn Minh Hoàng)

- **Build / commit:** nhánh `develop`, commit `0b0ae86`
- **Ngày giờ, người thực hiện:** `2026-12-10 14:42`, Nguyễn Minh Hoàng (Phần C)
- **Môi trường:** Windows, Node.js `v24.15.0`, PostgreSQL `16-alpine` (Docker), Vitest `2.1.9` + Supertest, Chrome (chạy thử giao diện `M11`–`M14` & Thống kê tại `http://localhost:5173`)
- **Bằng chứng tự động:** `npm --prefix server test` (`server/tests/part-c.test.ts`) — **9/9 tests passed** (4.22s); `server` & `client` ESLint **0 lỗi, 0 cảnh báo**; `tsc` & `vite build` đạt.

| Test case ID | Phạm vi kiểm tra | Kết luận | Ghi chú |
|---|---|---|---|
| TC-12 | Phân quyền API theo vai trò (E7) | **Passed** | Đã test chéo `bếp`, `thu ngân`, `quản lý` và chưa đăng nhập |
| TC-13 | Quản lý món, danh mục, song ngữ & lịch sử đơn (E1, E2, E8) | **Passed** | Đã test `422` danh mục còn món, `409` món đã vào đơn, cảnh báo thiếu EN |
| TC-14 | Quản lý bàn, QR & tài khoản nhận tiền (E3, E4) | **Passed** | Đã test PNG QR, tạo lại QR khi `Trống`, chuyển `Ngừng sử dụng`, validate STK |
| TC-15 | Quản lý nhân viên, khoá tức thì & tạm khoá 5 lần sai (E5, E6) | **Passed** | Đã test chặn khoá quản lý cuối, thu hồi phiên ngay, bắt đổi MK, khoá 5 lần sai |
| TC-17 | Bảo mật cookie, CSRF, phiên 8 giờ (N3, E6–E7) | **Passed (phần C)** | Chạy lại vế `device_token` / `Origin` phía khách sau khi Người B xong B-01 |

## 6. Truy vết phạm vi kiểm thử

| Nhóm yêu cầu PA2 | Test case bao phủ |
|---|---|
| A – Bàn và phiên | TC-02, TC-03, TC-10, TC-17 |
| B – Gọi món | TC-01, TC-04, TC-05, TC-16, TC-18 |
| C – Bếp và huỷ món | TC-06, TC-07 |
| D – Chốt đơn và thanh toán | TC-07, TC-09, TC-10, TC-11 |
| E – Quản lý, tài khoản, phân quyền | TC-12, TC-13, TC-14, TC-15, TC-17 |
| F – AI | TC-08, TC-16, TC-20 |
| N – Phi chức năng | TC-06, TC-08, TC-10, TC-17, TC-18, TC-19 |

---

*Tài liệu kiểm thử được lập theo đặc tả và thiết kế hiện có. Kết quả chạy phải được điền từ môi trường thực tế; tài liệu này không khẳng định các test case đã được thực thi.*
