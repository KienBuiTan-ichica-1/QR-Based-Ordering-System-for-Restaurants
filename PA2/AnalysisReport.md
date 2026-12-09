# Analysis Report: QR-Based Table and Order Management System with AI Dish Advisor for Restaurants

Môn: Nhập môn Công nghệ phần mềm. Tài liệu: Phân tích yêu cầu.

**Mục lục**

- [1. Bảng đánh giá thành viên](#1-bảng-đánh-giá-thành-viên)
- [2. Mô tả bài toán](#2-mô-tả-bài-toán)
- [3. Tổng quan yêu cầu](#3-tổng-quan-yêu-cầu)
  - [3.1. Danh sách các stakeholder](#31-danh-sách-các-stakeholder)
  - [3.2. Danh sách yêu cầu](#32-danh-sách-yêu-cầu)
- [4. Đặc tả yêu cầu](#4-đặc-tả-yêu-cầu)
  - [4.1. Sơ đồ Use Case](#41-sơ-đồ-use-case)
  - [4.2. Đặc tả Use Case](#42-đặc-tả-use-case)
- [5. Bản mẫu (Prototype)](#5-bản-mẫu-prototype)
  - [5.1. Màn hình của khách](#51-màn-hình-của-khách)
  - [5.2. Màn hình của nhân viên](#52-màn-hình-của-nhân-viên)

## 1. Bảng đánh giá thành viên

| MSSV | Họ tên | % đóng góp (tối đa 100%) | Chữ ký |
|---|---|---|---|
| 24120349 | Bùi Tấn Kiên | 100% | Kiên |
| 24120258 | Nguyễn Hoàng Kỳ Anh | 100% | Anh |
| 24120407 | Nguyễn Dương Hoàng Phi | 100% | Phi |
| 24120314 | Nguyễn Minh Hoàng | 100% | Hoàng |

## 2. Mô tả bài toán

Ở các quán ăn nhỏ, nhân viên thường ghi order ra giấy rồi chạy xuống bếp. Cách này hay ghi sai hoặc thất lạc đơn, bếp không biết đơn nào đến trước, và khách muốn gọi thêm món thì phải đợi nhân viên rảnh. Giờ đông khách thì quán thiếu người nên tình trạng còn tệ hơn. Khách mới đến lần đầu thường khó chọn món khi thực đơn dài mà không ai tư vấn, còn khách nước ngoài thì không đọc được thực đơn chỉ có tiếng Việt.

Nhóm xây dựng một web app quản lý bàn và gọi món bằng mã QR cho một quán ăn. Quy trình nghiệp vụ như sau:

1. Khách ngồi vào bàn. Thu ngân mở bàn trên hệ thống, hệ thống tạo một phiên phục vụ và một mã truy cập 6 chữ số cho bàn đó. Thu ngân đưa mã cho khách.
2. Khách quét mã QR dán trên bàn và xem thực đơn bằng tiếng Việt hoặc tiếng Anh. Việc xem thực đơn không cần mã. Muốn gọi món, khách nhập mã của bàn. Cả nhóm khách ngồi cùng bàn dùng chung mã nên cùng gọi vào một phiên và thấy món của cả bàn. Người ngoài không có mã thì không gọi món được.
3. Khách chọn món, ghi chú riêng cho từng món (ví dụ ít cay, không hành) và gửi đơn. Đơn hiện ngay trên màn hình bếp, ghi chú nằm cạnh món. Khách có thể gọi thêm nhiều lần và theo dõi món đang chờ, đang làm hay đã xong.
4. Khách chưa biết chọn gì có thể khai báo khẩu vị để AI gợi ý món trong thực đơn, hoặc hỏi AI về một món chưa biết. AI chỉ dựa trên dữ liệu món do quản lý nhập. Nếu AI lỗi, hệ thống gợi ý bằng bộ lọc đơn giản và việc gọi món vẫn bình thường.
5. Ăn xong, khách bấm chốt đơn. Từ lúc này bàn không gọi thêm được nữa. Hệ thống gộp các món chưa huỷ thành một hoá đơn tính theo giá lúc đặt. Khách chọn trả tiền mặt hoặc chuyển khoản. Với chuyển khoản, hệ thống hiện mã QR ngân hàng có sẵn số tiền và mã hoá đơn.
6. Thu ngân kiểm tra đã nhận tiền rồi bấm xác nhận. Hệ thống đóng phiên, xoá mã cũ và đưa bàn về trạng thái Trống để đón khách mới. Trước khi xác nhận, nếu khách muốn gọi thêm, thu ngân có thể mở lại phiên.
7. Quản lý lo thực đơn (món, giá, mô tả theo từng ngôn ngữ), bàn và mã QR, tài khoản nhận tiền và tài khoản nhân viên.

**Vòng đời các đối tượng chính**

| Đối tượng | Trạng thái | Chuyển trạng thái |
|---|---|---|
| Bàn | Trống, Đang phục vụ, Chờ thanh toán, Ngừng sử dụng | Trống sang Đang phục vụ khi thu ngân mở bàn. Đang phục vụ sang Chờ thanh toán khi khách chốt đơn. Chờ thanh toán sang Trống khi thu ngân xác nhận đã nhận tiền. Chờ thanh toán về Đang phục vụ khi thu ngân mở lại phiên. Trống sang Ngừng sử dụng khi quản lý xoá bàn đã từng có hoá đơn; bàn Ngừng sử dụng không mở lại được. |
| Phiên | Đang phục vụ, Đã chốt, Đã đóng | Tạo ở Đang phục vụ. Sang Đã chốt khi khách chốt đơn. Sang Đã đóng khi thanh toán xong. Từ Đã chốt có thể về Đang phục vụ nếu mở lại. |
| Món trong đơn | Chờ, Đang làm, Xong, Huỷ | Chờ sang Đang làm sang Xong. Món Xong có thể về Đang làm khi bấm nhầm, trong vòng 10 phút. Chỉ món ở Chờ mới sang Huỷ được. |
| Hoá đơn | Chờ thanh toán, Đã thanh toán, Đã huỷ | Tạo ở Chờ thanh toán khi chốt đơn. Sang Đã thanh toán khi thu ngân xác nhận. Sang Đã huỷ khi phiên được mở lại. |

**Môi trường hoạt động**

- Khách dùng trình duyệt trên điện thoại (Chrome, Safari), không cần cài ứng dụng.
- Nhân viên dùng trình duyệt trên máy tính bảng hoặc máy tính ở bếp, quầy thu ngân và máy của quản lý.
- Server chạy trên máy chủ Windows (Windows Server), có kết nối Internet để gọi dịch vụ AI.
- Quán dùng Wi-Fi ổn định. Phạm vi là một quán, một chi nhánh.

**Ràng buộc thiết kế và triển khai**

- Web app, ưu tiên hiển thị tốt trên điện thoại.
- Frontend dùng React, backend dùng Node.js (Express), cơ sở dữ liệu PostgreSQL. Đơn mới và trạng thái món cập nhật thời gian thực bằng WebSocket (Socket.IO).
- Thanh toán bằng tiền mặt hoặc chuyển khoản. QR chuyển khoản theo chuẩn VietQR. Nhóm không tích hợp cổng thanh toán và không tự đối soát với ngân hàng, nên thu ngân xác nhận đã nhận tiền bằng tay.
- AI dùng mô hình ngôn ngữ lớn (LLM) qua API bên ngoài. API key chỉ lưu ở server.
- Giao diện khách và thực đơn có tiếng Việt và tiếng Anh. Giao diện nhân viên chỉ có tiếng Việt.
- Tài liệu viết bằng markdown kèm html, mã nguồn quản lý bằng Git.

**Ngoài phạm vi:** quản lý kho, nhân sự và lương, đặt bàn trước, giao hàng, khuyến mãi, thống kê doanh thu, tự động đối soát thanh toán, huấn luyện mô hình AI riêng, ngôn ngữ ngoài tiếng Việt và tiếng Anh, tài khoản khách hàng, ứng dụng mobile riêng.

## 3. Tổng quan yêu cầu

### 3.1. Danh sách các stakeholder

| STT | Stakeholder | Mô tả |
|---|---|---|
| 1 | Khách | Người ăn tại quán. Quét QR, nhập mã bàn, gọi món, hỏi AI, chốt đơn và thanh toán. Cần thao tác nhanh, không phải cài ứng dụng, món lên đúng yêu cầu và tiền đúng. |
| 2 | Thu ngân | Mở bàn, đưa mã cho khách, xác nhận đã nhận tiền, đóng bàn, có thể huỷ món và mở lại phiên. Cần biết rõ bàn nào đang chờ thanh toán. |
| 3 | Nhân viên bếp | Nhận đơn, đọc ghi chú của khách, đổi trạng thái món, báo hết món. Cần thấy đơn đúng thứ tự và không bỏ sót ghi chú. |
| 4 | Quản lý (chủ quán) | Quản lý thực đơn, giá, bàn, mã QR, tài khoản nhận tiền và tài khoản nhân viên. Chịu trách nhiệm vận hành và dữ liệu của quán. |
| 5 | Dịch vụ AI | Hệ thống bên ngoài (nhà cung cấp mô hình ngôn ngữ lớn). Nhận yêu cầu gợi ý và hỏi đáp qua API, trả về kết quả. Tính phí theo lượt dùng và cần Internet. |
| 6 | Ngân hàng của quán | Hệ thống bên ngoài nhận tiền chuyển khoản. Không kết nối với phần mềm, thu ngân đối chiếu thủ công. |
| 7 | Nhóm phát triển | Phân tích, thiết kế, cài đặt, kiểm thử và triển khai hệ thống. |
| 8 | Giảng viên | Đánh giá tài liệu và sản phẩm của môn học. |

### 3.2. Danh sách yêu cầu

#### 3.2.1. Đặc tả yêu cầu chức năng

Các yêu cầu được đánh số theo nhóm. Chữ cái đầu là nhóm, số sau là thứ tự.

**Nhóm A. Bàn và phiên phục vụ**

| Mã | Nội dung yêu cầu |
|---|---|
| A1 | Mỗi bàn có một mã QR riêng, chứa đường dẫn trang thực đơn kèm mã bàn. |
| A2 | Bàn có bốn trạng thái: Trống, Đang phục vụ, Chờ thanh toán, Ngừng sử dụng. Bàn mới tạo ở trạng thái Trống. |
| A3 | Thu ngân mở bàn Trống. Hệ thống tạo phiên mới, sinh mã truy cập ngẫu nhiên 6 chữ số và đổi bàn sang Đang phục vụ. Mỗi bàn chỉ có tối đa một phiên đang mở. |
| A4 | Thu ngân xem được mã của phiên đang mở và có thể cấp mã mới. Mã cũ và mọi token đã cấp bằng mã cũ bị thu hồi. |
| A5 | Khách xem thực đơn và hỏi AI không cần mã. Muốn gọi món, khách phải nhập đúng mã của bàn. |
| A6 | Nhập sai 5 lần liên tiếp trên một thiết bị thì thiết bị đó bị khoá nhập mã 5 phút. |
| A7 | Nhập đúng mã, hệ thống cấp token gắn với phiên cho thiết bị. Token có hiệu lực đến khi phiên đóng hoặc đến khi thu ngân cấp mã mới. |
| A8 | Khi phiên đóng, mã và mọi token của phiên bị thu hồi, bàn về Trống. |

**Nhóm B. Gọi món**

| Mã | Nội dung yêu cầu |
|---|---|
| B1 | Thực đơn hiển thị theo danh mục. Mỗi món có tên, mô tả, ảnh, giá, thẻ vị, mức cay, tình trạng. |
| B2 | Món bị ẩn không hiển thị. Món hết hiển thị mờ và không chọn được. |
| B3 | Khách thêm món vào giỏ, chọn số lượng và ghi chú tự do cho từng món (tối đa 200 ký tự). Ghi chú không làm đổi giá. |
| B4 | Khi gửi đơn, hệ thống chỉ chấp nhận nếu phiên đang Đang phục vụ, thiết bị đã vào bàn, các món còn bán, và không vượt giới hạn mặc định 20 món mỗi đơn, 5 đơn mỗi phút mỗi thiết bị. Mỗi món được lưu cùng giá tại thời điểm đặt. Nếu giá món trong giỏ đã đổi, hệ thống cập nhật giá mới vào giỏ, báo cho khách và chưa tạo đơn cho đến khi khách gửi lại. |
| B5 | Mỗi lần gửi đơn mang một mã yêu cầu riêng. Gửi lại cùng mã không tạo thêm đơn. |
| B6 | Khách gọi thêm nhiều lần trong cùng phiên. Mọi thiết bị trong phiên thấy tất cả đơn của bàn. |
| B7 | Khách xem trạng thái từng món (Chờ, Đang làm, Xong, Huỷ), tự cập nhật không cần tải lại. |
| B8 | Khách chọn tiếng Việt hoặc tiếng Anh, hệ thống ghi nhớ lựa chọn trên thiết bị. Món chưa có bản tiếng Anh hiển thị bản tiếng Việt. |

**Nhóm C. Bếp và huỷ món**

| Mã | Nội dung yêu cầu |
|---|---|
| C1 | Màn hình bếp liệt kê các món chưa xong theo thứ tự gửi, kèm bàn, số lượng và ghi chú in đậm cạnh món. Món vừa chuyển sang Xong vẫn hiện thêm ở mục "Vừa xong" trong 10 phút. |
| C2 | Đơn mới hiện trên màn hình bếp không cần tải lại và được đánh dấu "Mới". |
| C3 | Bếp chuyển món theo thứ tự Chờ, Đang làm, Xong và có thể đưa món Xong về Đang làm trong vòng 10 phút. Mỗi lần đổi, khách của bàn thấy ngay. |
| C4 | Bếp báo hết món. Món chuyển sang Hết, khách không gọi được, hệ thống liệt kê các món đang Chờ của món đó để nhân viên huỷ. Khi có nguyên liệu lại, bếp bật lại Còn món (quản lý cũng làm được ở màn hình quản lý thực đơn, U012). |
| C5 | Nhân viên (bếp hoặc thu ngân) huỷ được món đang Chờ, kèm lý do. Hệ thống ghi người huỷ, lý do, thời điểm. Món huỷ không tính tiền. Món đã Đang làm hoặc Xong không huỷ được trên hệ thống. |

**Nhóm D. Chốt đơn và thanh toán**

| Mã | Nội dung yêu cầu |
|---|---|
| D1 | Khách bấm chốt đơn. Hệ thống hiện tổng tiền tạm và cảnh báo sau đó không gọi thêm được. Khách xác nhận mới chốt. |
| D2 | Khi chốt, phiên sang Đã chốt, bàn sang Chờ thanh toán, hệ thống không nhận đơn mới của bàn đó. |
| D3 | Hệ thống tạo hoá đơn gộp mọi món chưa huỷ của phiên. Tổng tiền bằng tổng của số lượng nhân giá lúc đặt. |
| D4 | Khách chọn tiền mặt hoặc chuyển khoản. Với chuyển khoản, hệ thống tạo QR VietQR chứa tài khoản của quán, số tiền và mã hoá đơn, hiển thị trên điện thoại khách. Với tiền mặt, bàn vào danh sách chờ thu của thu ngân. Thông tin tài khoản nhận tiền được lưu cùng hoá đơn lúc tạo, nên đổi tài khoản sau đó không ảnh hưởng hoá đơn đang chờ. |
| D5 | Khách có thể bấm "Tôi đã chuyển khoản" để thu ngân thấy bàn được đánh dấu. Việc này không đóng bàn. |
| D6 | Chỉ thu ngân xác nhận đã nhận tiền. Hệ thống ghi hoá đơn Đã thanh toán, người xác nhận, hình thức, thời điểm. |
| D7 | Sau khi xác nhận, phiên Đã đóng, mã và token bị thu hồi, bàn về Trống. Hệ thống không tự đóng bàn khi chưa có xác nhận. |
| D8 | Trước khi thu ngân xác nhận, thu ngân có thể mở lại phiên. Hoá đơn tạm chuyển Đã huỷ, phiên và bàn về Đang phục vụ. Nếu khách đã bấm "Tôi đã chuyển khoản", hệ thống cảnh báo thu ngân trước khi mở lại. Khi chốt lại, hệ thống tạo hoá đơn mới. |
| D9 | Hoá đơn tính theo giá lúc đặt, nên đổi giá sau đó không làm thay đổi đơn và hoá đơn đã có. |

**Nhóm E. Quản lý, tài khoản và phân quyền**

| Mã | Nội dung yêu cầu |
|---|---|
| E1 | Quản lý thêm, sửa, ẩn, hiện món với tên, mô tả, nguyên liệu chính (đều nhập bằng tiếng Việt và tiếng Anh), giá, ảnh, danh mục, thẻ vị, mức cay, chế độ ăn phù hợp, tình trạng còn hoặc hết. Thẻ vị và mức cay là giá trị cố định, nhãn hiển thị lấy từ chuỗi giao diện theo ngôn ngữ. |
| E2 | Món đã từng nằm trong đơn không xoá hẳn, chỉ ẩn. Món chưa từng nằm trong đơn thì xoá hẳn được. |
| E3 | Quản lý thêm, sửa, xoá bàn (không xoá được bàn đang phục vụ hoặc chờ thanh toán; bàn đã từng có hoá đơn chỉ chuyển sang ngừng sử dụng để giữ lịch sử), tải mã QR và tạo lại QR khi bàn đang Trống. |
| E4 | Quản lý nhập tài khoản ngân hàng nhận tiền (ngân hàng, số tài khoản, tên chủ tài khoản). Chỉ quản lý xem và sửa được. |
| E5 | Quản lý tạo, khoá hoặc mở khoá tài khoản nhân viên, đặt lại mật khẩu và gán vai trò: bếp, thu ngân, quản lý. |
| E6 | Nhân viên đăng nhập bằng tên đăng nhập và mật khẩu. Sai 5 lần liên tiếp thì tài khoản bị tạm khoá đăng nhập vài phút rồi tự mở lại (khác với khoá bởi quản lý ở E5). Phiên làm việc của nhân viên hết hạn khi quá 8 giờ không thao tác (cấu hình được), khác với phiên phục vụ của bàn. |
| E7 | Mỗi vai trò chỉ dùng được chức năng của mình, quản lý không mặc nhiên có quyền của bếp và thu ngân. Backend kiểm tra quyền ở mọi API, không chỉ ẩn nút trên giao diện. |
| E8 | Quản lý tạo, sửa, xoá danh mục món. Tên danh mục nhập bằng tiếng Việt và tiếng Anh. Danh mục còn món thì không xoá được. |

**Nhóm F. Gợi ý và hỏi đáp bằng AI**

| Mã | Nội dung yêu cầu |
|---|---|
| F1 | Khách khai báo khẩu vị (cay, ngọt, chua, mặn, chọn nhiều), chế độ ăn (ví dụ ăn chay), ngân sách tối đa mỗi món và có thể ghi thêm yêu cầu tự do. |
| F2 | Hệ thống gửi cho dịch vụ AI danh sách món đang bán (tên, mô tả, nguyên liệu, thẻ vị, mức cay, chế độ ăn phù hợp, giá) và yêu cầu của khách. Dịch vụ AI trả về danh sách món và lý do ngắn. |
| F3 | Hệ thống kiểm tra kết quả bằng mã chương trình: chỉ giữ món có thật, đang bán, phù hợp chế độ ăn, trong ngân sách, tối đa 5 món. |
| F4 | Hệ thống hiển thị gợi ý kèm lý do và cho thêm món vào giỏ trong một thao tác. |
| F5 | Khách hỏi AI về một món (tối đa 300 ký tự). AI chỉ trả lời dựa trên dữ liệu của món đó. Nếu thiếu thông tin thì nói rõ chưa có và đề nghị hỏi nhân viên. Câu hỏi ngoài thực đơn bị từ chối lịch sự. |
| F6 | Với câu hỏi về dị ứng, hệ thống trả lời cố định là hãy hỏi nhân viên. Mọi gợi ý và câu trả lời đều kèm lưu ý rằng nội dung từ AI không thay thế thông tin dị ứng. |
| F7 | AI trả lời bằng ngôn ngữ khách đang chọn. |
| F8 | Nếu dịch vụ AI lỗi hoặc quá 10 giây chưa trả lời, hệ thống dùng gợi ý dự phòng bằng bộ lọc theo thẻ vị, chế độ ăn, ngân sách. Việc gọi món và thanh toán không bị ảnh hưởng. |
| F9 | Mỗi thiết bị có giới hạn số lượt hỏi AI, mặc định 20 lượt mỗi 24 giờ, tính cả khi chưa vào bàn. Thiết bị được nhận diện bằng một token ngẫu nhiên do server cấp cho trình duyệt, không gắn với danh tính. Server đếm thêm theo địa chỉ IP để hạn chế việc xoá cookie. |

#### 3.2.2. Đặc tả yêu cầu phi chức năng

| Mã | Nhóm | Yêu cầu |
|---|---|---|
| N1 | Hiệu năng | Ở mạng bình thường, với tối đa 10 bàn dùng cùng lúc: tải trang thực đơn, mở bàn, gửi đơn (không tính AI) và hiện QR thanh toán đều phản hồi trong 3 giây. Đơn mới và thay đổi trạng thái món hiện trên màn hình bếp và màn hình khách trong 3 giây. |
| N2 | Chịu lỗi khi AI hỏng | Dịch vụ AI lỗi hoặc quá 10 giây thì dùng phương án dự phòng. Xem thực đơn, gọi món và thanh toán vẫn hoạt động bình thường. |
| N3 | Bảo mật | Dùng HTTPS khi triển khai công khai. Mật khẩu nhân viên lưu dạng băm. Mã truy cập sinh ngẫu nhiên và hết hạn khi đóng phiên. Mọi API kiểm tra quyền ở backend. API key của AI lưu ở biến môi trường trên server, không đưa vào frontend hay Git. Dữ liệu đầu vào được kiểm tra và làm sạch (chống SQL injection, XSS), các thao tác của nhân viên có chống CSRF. |
| N4 | Toàn vẹn dữ liệu | Tổng tiền chính xác theo giá lúc đặt. Gửi đơn không bị trùng khi bấm nhiều lần hoặc mạng chậm. Các thao tác gửi đơn, chốt đơn, đóng phiên xử lý nhất quán khi nhiều người thao tác cùng lúc, dùng giao dịch CSDL. |
| N5 | Khôi phục | PostgreSQL là nguồn dữ liệu chính, WebSocket chỉ để thông báo. Mất kết nối rồi có lại thì giao diện tải lại trạng thái từ server. CSDL được sao lưu định kỳ. |
| N6 | Dễ sử dụng | Khách không cần đăng ký hay cài ứng dụng. Giao diện khách dùng tốt từ chiều rộng màn hình 360 px, chữ và nút đủ lớn để bấm bằng ngón tay. |
| N7 | Tương thích | Khách dùng Chrome hoặc Safari phiên bản gần đây. Nhân viên dùng Chrome hoặc Edge. |
| N8 | Đa ngôn ngữ | Chuỗi giao diện tách khỏi mã nguồn để thêm ngôn ngữ mới không phải sửa mã. Tên, mô tả, nguyên liệu của món và tên danh mục lưu theo từng ngôn ngữ. Thẻ vị và mức cay là giá trị cố định, nhãn hiển thị lấy từ chuỗi giao diện. Thiếu bản tiếng Anh thì hiển thị bản tiếng Việt. |
| N9 | Triển khai và bảo trì | Chạy trên Windows Server, server chạy nền như một dịch vụ, có ghi log lỗi. |
| N10 | Riêng tư | Hệ thống không yêu cầu thông tin cá nhân của khách. Thiết bị chỉ được nhận diện bằng token ngẫu nhiên, không gắn với danh tính. Địa chỉ IP chỉ dùng tạm thời để đếm giới hạn lượt hỏi, không lưu cùng token và không gắn với danh tính. Dữ liệu gửi cho dịch vụ AI chỉ gồm thông tin thực đơn, khẩu vị và câu hỏi, và nội dung câu hỏi AI không được ghi vào log. |

## 4. Đặc tả yêu cầu

### 4.1. Sơ đồ Use Case

Sơ đồ dưới đây vẽ bằng Mermaid. Hình chữ nhật là tác nhân, hình bầu dục là use case. Nhân viên là tác nhân tổng quát của bếp, thu ngân và quản lý, nên cả ba đều dùng chung U014. Dịch vụ AI là tác nhân phụ.

```mermaid
flowchart LR
  K["Khách"]
  TN["Thu ngân"]
  BEP["Nhân viên bếp"]
  QL["Quản lý"]
  NV["Nhân viên"]
  AI["Dịch vụ AI<br/>(hệ thống ngoài)"]
  subgraph SYS["Hệ thống quản lý bàn và gọi món"]
    direction LR
    subgraph G1["Phía khách"]
      direction TB
      U001(["U001 Xem thực đơn"])
      U003(["U003 Vào bàn bằng mã truy cập"])
      U004(["U004 Gọi món"])
      U005(["U005 Theo dõi trạng thái món"])
      U006(["U006 Gợi ý món theo khẩu vị bằng AI"])
      U007(["U007 Hỏi đáp về món bằng AI"])
      U010(["U010 Chốt đơn và thanh toán"])
    end
    subgraph G2["Phía bếp và thu ngân"]
      direction TB
      U002(["U002 Mở bàn và cấp mã truy cập"])
      U011(["U011 Xác nhận thanh toán và đóng bàn"])
      U008(["U008 Xử lý đơn ở bếp"])
      U009(["U009 Huỷ món"])
    end
    subgraph G3["Phía quản lý"]
      direction TB
      U012(["U012 Quản lý thực đơn"])
      U013(["U013 Quản lý bàn, mã QR và tài khoản nhận tiền"])
      U015(["U015 Quản lý tài khoản nhân viên"])
    end
    U014(["U014 Đăng nhập và phân quyền"])
  end
  K --- U001
  K --- U003
  K --- U004
  K --- U005
  K --- U006
  K --- U007
  K --- U010
  U004 -.->|include| U003
  U005 -.->|include| U003
  U010 -.->|include| U003
  U006 -.->|extend| U001
  U007 -.->|extend| U001
  U006 --- AI
  U007 --- AI
  TN --- U002
  TN --- U011
  TN --- U009
  BEP --- U008
  BEP --- U009
  QL --- U012
  QL --- U013
  QL --- U015
  TN -->|là một| NV
  BEP -->|là một| NV
  QL -->|là một| NV
  NV --- U014
```

**Truy vết yêu cầu chức năng tới use case**

Bảng dưới đây truy vết từng yêu cầu ở mục 3.2.1 tới các use case đặc tả ở mục 4.2. Mã A1–F9 giữ nguyên theo nhóm yêu cầu.

| Mã | Use case liên quan |
|---|---|
| A1 | U001, U013 |
| A2 | U002, U011, U013 |
| A3 | U002 |
| A4 | U002 |
| A5 | U001, U003, U006, U007 |
| A6 | U003 |
| A7 | U003 |
| A8 | U011 |
| B1 | U001 |
| B2 | U001, U012 |
| B3 | U004 |
| B4 | U004 |
| B5 | U004 |
| B6 | U004, U005 |
| B7 | U005, U008 |
| B8 | U001, U004 |
| C1 | U008 |
| C2 | U008 |
| C3 | U008 |
| C4 | U008, U009, U012 |
| C5 | U009 |
| D1 | U010 |
| D2 | U010 |
| D3 | U010 |
| D4 | U010, U013 |
| D5 | U010 |
| D6 | U011 |
| D7 | U011 |
| D8 | U011 |
| D9 | U010, U012 |
| E1 | U012 |
| E2 | U012 |
| E3 | U013 |
| E4 | U013 |
| E5 | U015 |
| E6 | U014 |
| E7 | U012, U013, U014, U015 |
| E8 | U012 |
| F1 | U006 |
| F2 | U006 |
| F3 | U006 |
| F4 | U006 |
| F5 | U007 |
| F6 | U006, U007 |
| F7 | U006, U007 |
| F8 | U006, U007 |
| F9 | U006, U007 |

### 4.2. Đặc tả Use Case

#### 4.2.1. U001 - Xem thực đơn

| Use case ID | **U001** |
|---|---|
| Tên use case | Xem thực đơn |
| Tóm tắt | Khách quét mã QR của bàn để xem thực đơn theo danh mục. Bước này không cần mã truy cập. |
| Tác nhân | Khách |
| Điều kiện tiên quyết | Bàn có mã QR hợp lệ. Thiết bị của khách có kết nối Internet. |
| Kết quả | Khách xem được các món đang hiển thị, với tên, mô tả, giá bằng ngôn ngữ đã chọn. |
| Kịch bản chính | 1. Khách quét mã QR dán trên bàn.<br>2. Hệ thống mở trang thực đơn và xác định bàn từ đường dẫn.<br>3. Hệ thống hiển thị danh mục và các món (ảnh, tên, giá, thẻ vị, mức cay).<br>4. Khách chọn danh mục và cuộn xem món.<br>5. Khách bấm vào một món để xem chi tiết (mô tả, nguyên liệu chính). |
| Kịch bản phụ | 2a. Mã bàn không tồn tại hoặc bàn đang Ngừng sử dụng: hệ thống báo "QR không hợp lệ, vui lòng hỏi nhân viên".<br>3a. Khách đổi ngôn ngữ (Việt/Anh): giao diện và thực đơn đổi theo. Món chưa có bản tiếng Anh vẫn hiện bản tiếng Việt.<br>3b. Món đã hết: hiển thị mờ, có nhãn "Hết món", không chọn được. Món đã ẩn thì không hiển thị.<br>3c. Mất kết nối: hiển thị thông báo và nút thử lại. |
| Ràng buộc phi chức năng | Trang thực đơn tải xong trong 3 giây ở mạng bình thường. Hiển thị tốt từ chiều rộng màn hình 360 px. |

#### 4.2.2. U002 - Mở bàn và cấp mã truy cập

| Use case ID | **U002** |
|---|---|
| Tên use case | Mở bàn và cấp mã truy cập |
| Tóm tắt | Khi khách ngồi vào, thu ngân mở bàn. Hệ thống tạo phiên phục vụ và mã truy cập 6 chữ số để thu ngân đưa cho khách. |
| Tác nhân | Thu ngân |
| Điều kiện tiên quyết | Thu ngân đã đăng nhập (U014). Bàn đang ở trạng thái Trống. |
| Kết quả | Bàn chuyển sang Đang phục vụ. Có một phiên mới và một mã truy cập đang có hiệu lực. |
| Kịch bản chính | 1. Thu ngân mở màn hình Danh sách bàn.<br>2. Thu ngân chọn bàn Trống mà khách vừa ngồi.<br>3. Thu ngân bấm "Mở bàn".<br>4. Hệ thống tạo phiên mới, sinh mã ngẫu nhiên 6 chữ số và đổi trạng thái bàn thành Đang phục vụ.<br>5. Hệ thống hiển thị mã lớn trên màn hình.<br>6. Thu ngân đọc hoặc đưa mã cho khách. |
| Kịch bản phụ | 2a. Bàn không ở trạng thái Trống: nút "Mở bàn" bị vô hiệu. Nếu bàn đang phục vụ, thu ngân chỉ xem được mã hiện tại.<br>4a. Hai thu ngân cùng mở một bàn: hệ thống chỉ tạo một phiên, người đến sau nhận thông báo bàn đã được mở.<br>6a. Mã bị lộ: thu ngân bấm "Cấp mã mới". Mã cũ và các thiết bị đã vào bàn bằng mã cũ bị thu hồi, khách cần nhập mã mới. |
| Ràng buộc phi chức năng | Mã sinh bằng bộ sinh số ngẫu nhiên an toàn. Mở bàn phản hồi trong 3 giây. |

#### 4.2.3. U003 - Vào bàn bằng mã truy cập

| Use case ID | **U003** |
|---|---|
| Tên use case | Vào bàn bằng mã truy cập |
| Tóm tắt | Khách nhập mã do thu ngân đưa để được phép gọi món vào phiên của bàn. |
| Tác nhân | Khách |
| Điều kiện tiên quyết | Khách đã quét QR của một bàn hợp lệ và đã có mã. Để gọi món, bàn phải đang Đang phục vụ, các trường hợp khác xử lý ở kịch bản phụ. |
| Kết quả | Thiết bị của khách được cấp quyền gọi món trong phiên, kéo dài đến khi phiên đóng hoặc thu ngân cấp mã mới. |
| Kịch bản chính | 1. Khách quét QR và vào trang thực đơn.<br>2. Khách bấm "Gọi món" hoặc thêm một món vào giỏ.<br>3. Hệ thống yêu cầu nhập mã của bàn.<br>4. Khách nhập mã 6 chữ số.<br>5. Hệ thống đối chiếu với mã của phiên đang mở tại bàn.<br>6. Mã đúng: hệ thống cấp một token gắn với phiên cho thiết bị và mở chức năng gọi món. |
| Kịch bản phụ | 5a. Sai mã: hệ thống báo lỗi, cho nhập lại và đếm số lần sai.<br>5b. Sai 5 lần liên tiếp: khoá nhập mã trên thiết bị đó 5 phút và hiển thị thời gian còn lại.<br>5c. Bàn chưa được mở: hệ thống báo "Bàn chưa mở, vui lòng gọi nhân viên".<br>5d. Bàn đang Chờ thanh toán: không cho vào gọi món, khách chỉ xem thực đơn.<br>6a. Thiết bị đã có token hợp lệ (ví dụ tải lại trang): bỏ qua bước nhập mã. |
| Ràng buộc phi chức năng | Mã truy cập không xuất hiện trong đường dẫn. Token khó đoán và được kiểm tra ở backend ở mọi lần gọi. |

#### 4.2.4. U004 - Gọi món

| Use case ID | **U004** |
|---|---|
| Tên use case | Gọi món |
| Tóm tắt | Khách chọn món, ghi chú riêng cho từng món và gửi đơn xuống bếp. Khách có thể gọi thêm nhiều lần trong cùng phiên. |
| Tác nhân | Khách |
| Điều kiện tiên quyết | Thiết bị đã vào bàn (U003). Phiên đang ở trạng thái Đang phục vụ. |
| Kết quả | Đơn mới được tạo, các món ở trạng thái Chờ. Bếp thấy đơn. Mọi thiết bị trong phiên thấy đơn này. |
| Kịch bản chính | 1. Khách thêm món từ thực đơn vào giỏ.<br>2. Khách chọn số lượng.<br>3. Khách nhập ghi chú cho món nếu cần (tối đa 200 ký tự).<br>4. Khách xem lại giỏ: tên món, số lượng, ghi chú, tạm tính.<br>5. Khách bấm "Gửi đơn".<br>6. Hệ thống kiểm tra phiên còn phục vụ, các món còn bán, số món trong đơn và tần suất gửi.<br>7. Hệ thống tạo đơn, lưu từng món cùng giá tại thời điểm đặt, trạng thái Chờ.<br>8. Hệ thống đẩy đơn tới màn hình bếp và cập nhật danh sách món của bàn cho các thiết bị trong phiên.<br>9. Hệ thống báo "Đã gửi đơn" và làm trống giỏ. |
| Kịch bản phụ | 3a. Ghi chú vượt 200 ký tự: không cho nhập thêm.<br>5a. Giỏ trống: nút "Gửi đơn" bị vô hiệu.<br>5b. Mạng chậm, khách bấm gửi nhiều lần hoặc không nhận được phản hồi: mỗi lần gửi mang một mã yêu cầu riêng, server chỉ tạo một đơn cho mỗi mã.<br>6a. Phiên đã chốt hoặc đã đóng: từ chối đơn và báo không gọi thêm được.<br>6b. Có món đã hết hoặc bị ẩn từ lúc khách thêm vào giỏ: từ chối đơn, nêu rõ món nào, khách bỏ món đó rồi gửi lại.<br>6c. Vượt giới hạn mặc định (20 món mỗi đơn, 5 đơn mỗi phút mỗi thiết bị): từ chối và nêu lý do.<br>6d. Giá của món trong giỏ đã đổi từ lúc khách thêm vào: hệ thống không tạo đơn, cập nhật giá mới vào giỏ, báo cho khách và chờ khách bấm "Gửi đơn" lại.<br>9a. Khách gọi thêm: lặp lại từ bước 1 trong cùng phiên, không cần nhập lại mã. |
| Ràng buộc phi chức năng | Gửi đơn phản hồi trong 3 giây (không tính AI). Đơn tới bếp trong 3 giây. Tạo đơn và ghi các món nằm trong một giao dịch CSDL. |

#### 4.2.5. U005 - Theo dõi trạng thái món

| Use case ID | **U005** |
|---|---|
| Tên use case | Theo dõi trạng thái món |
| Tóm tắt | Khách xem các món của cả bàn đang chờ, đang làm hay đã xong. |
| Tác nhân | Khách |
| Điều kiện tiên quyết | Thiết bị đã vào bàn. Bàn có ít nhất một đơn. |
| Kết quả | Khách biết tiến độ từng món mà không cần hỏi nhân viên. |
| Kịch bản chính | 1. Khách mở màn hình "Đơn của bàn".<br>2. Hệ thống liệt kê các đơn theo thời gian. Mỗi món có số lượng, ghi chú và trạng thái (Chờ, Đang làm, Xong, Huỷ).<br>3. Khi bếp đổi trạng thái, hệ thống cập nhật ngay trên màn hình khách, không cần tải lại. |
| Kịch bản phụ | 2a. Món bị huỷ: hiển thị Huỷ kèm lý do và không tính vào tổng tiền.<br>3a. Mất kết nối rồi có lại: giao diện tải lại toàn bộ trạng thái từ server. |
| Ràng buộc phi chức năng | Cập nhật trong 3 giây. Chỉ các thiết bị thuộc phiên mới nhận dữ liệu của bàn. |

#### 4.2.6. U006 - Gợi ý món theo khẩu vị bằng AI

| Use case ID | **U006** |
|---|---|
| Tên use case | Gợi ý món theo khẩu vị bằng AI |
| Tóm tắt | Khách khai báo khẩu vị, chế độ ăn và ngân sách. Hệ thống nhờ dịch vụ AI chọn các món phù hợp trong thực đơn và giải thích lý do. |
| Tác nhân | Khách. Tác nhân phụ: Dịch vụ AI. |
| Điều kiện tiên quyết | Thực đơn có món đang bán. Thiết bị của khách chưa dùng hết số lượt hỏi AI (mặc định 20 lượt mỗi 24 giờ). |
| Kết quả | Khách nhận tối đa 5 món gợi ý, mỗi món có lý do, và có thể thêm vào giỏ ngay. |
| Kịch bản chính | 1. Khách mở "Gợi ý cho tôi".<br>2. Khách chọn khẩu vị (cay, ngọt, chua, mặn), chế độ ăn (ví dụ ăn chay), ngân sách tối đa mỗi món và có thể ghi thêm yêu cầu tự do.<br>3. Khách bấm "Gợi ý".<br>4. Hệ thống gửi cho dịch vụ AI danh sách món đang bán (tên, mô tả, nguyên liệu, thẻ vị, mức cay, chế độ ăn phù hợp, giá) cùng yêu cầu của khách.<br>5. Dịch vụ AI trả về danh sách món và lý do ngắn cho từng món.<br>6. Hệ thống kiểm tra: chỉ giữ món có thật trong thực đơn, đang bán, phù hợp chế độ ăn, trong ngân sách, tối đa 5 món.<br>7. Hệ thống hiển thị gợi ý (tên, giá, lý do) bằng ngôn ngữ khách chọn, kèm lưu ý "không thay thế thông tin dị ứng".<br>8. Khách bấm "Thêm vào giỏ" ở món muốn gọi, tiếp tục ở U004. |
| Kịch bản phụ | 2a. Khách chưa chọn tiêu chí nào: hệ thống yêu cầu chọn ít nhất một tiêu chí.<br>4a. Dịch vụ AI lỗi, quá 10 giây chưa trả lời hoặc trả sai định dạng: hệ thống dùng gợi ý dự phòng, lọc món theo thẻ vị, chế độ ăn và ngân sách, và báo "đang dùng gợi ý cơ bản".<br>6a. Sau khi lọc không còn món phù hợp: thông báo và đề nghị nới điều kiện.<br>1a. Hết lượt hỏi AI: thông báo, vẫn dùng được gợi ý cơ bản. |
| Ràng buộc phi chức năng | API key của dịch vụ AI chỉ nằm ở server. Không gửi thông tin định danh của khách. Nếu AI lỗi, khách vẫn xem thực đơn, gọi món và thanh toán bình thường. |

#### 4.2.7. U007 - Hỏi đáp về món bằng AI

| Use case ID | **U007** |
|---|---|
| Tên use case | Hỏi đáp về món bằng AI |
| Tóm tắt | Khách hỏi AI về một món chưa biết: món là gì, vị ra sao, có nguyên liệu gì, cay mức nào, ăn thế nào. |
| Tác nhân | Khách. Tác nhân phụ: Dịch vụ AI. |
| Điều kiện tiên quyết | Món đang có trong thực đơn. Thiết bị của khách chưa dùng hết số lượt hỏi AI (mặc định 20 lượt mỗi 24 giờ). |
| Kết quả | Khách nhận câu trả lời dựa trên dữ liệu món do quản lý nhập, bằng ngôn ngữ khách chọn. |
| Kịch bản chính | 1. Khách mở chi tiết một món và bấm "Hỏi AI về món này".<br>2. Khách chọn câu hỏi có sẵn (món là gì, vị, nguyên liệu, mức cay, cách ăn) hoặc nhập câu hỏi (tối đa 300 ký tự).<br>3. Hệ thống gửi cho dịch vụ AI dữ liệu của đúng món đó, câu hỏi và ngôn ngữ.<br>4. Dịch vụ AI trả lời chỉ dựa trên dữ liệu được cung cấp.<br>5. Hệ thống hiển thị câu trả lời kèm lưu ý về dị ứng. |
| Kịch bản phụ | 1a. Hết lượt hỏi AI: thông báo và hiển thị mô tả, nguyên liệu có sẵn của món; không gọi dịch vụ AI.<br>3a. Dịch vụ AI lỗi hoặc quá thời gian: hiển thị mô tả và nguyên liệu có sẵn của món.<br>4a. Dữ liệu món không có thông tin khách hỏi: AI nói rõ chưa có thông tin và đề nghị hỏi nhân viên.<br>4b. Câu hỏi ngoài thực đơn: AI từ chối lịch sự và gợi ý hỏi về món.<br>4c. Khách hỏi về dị ứng: hệ thống trả lời cố định là hãy hỏi nhân viên để xác nhận, không để AI kết luận món có an toàn hay không. |
| Ràng buộc phi chức năng | Thời gian chờ tối đa 10 giây. Mỗi lượt hỏi được tính vào giới hạn của thiết bị. |

#### 4.2.8. U008 - Xử lý đơn ở bếp

| Use case ID | **U008** |
|---|---|
| Tên use case | Xử lý đơn ở bếp |
| Tóm tắt | Nhân viên bếp xem đơn mới, đọc ghi chú của khách, đổi trạng thái món và báo hết món. |
| Tác nhân | Nhân viên bếp |
| Điều kiện tiên quyết | Nhân viên bếp đã đăng nhập (U014). |
| Kết quả | Trạng thái món được cập nhật và khách của bàn thấy ngay. |
| Kịch bản chính | 1. Nhân viên bếp mở màn hình bếp.<br>2. Hệ thống liệt kê các món chưa xong theo thứ tự gửi, nhóm theo bàn, ghi chú của khách in đậm cạnh món. Món vừa xong hiện thêm ở mục "Vừa xong" trong 10 phút.<br>3. Đơn mới xuất hiện ngay và được đánh dấu "Mới".<br>4. Nhân viên bấm "Bắt đầu" để chuyển món sang Đang làm.<br>5. Khi làm xong, nhân viên bấm "Xong".<br>6. Hệ thống ghi thời điểm đổi trạng thái và đẩy cho khách. |
| Kịch bản phụ | 4a. Hết nguyên liệu: nhân viên bấm "Hết món". Món chuyển sang Hết, khách không gọi được nữa. Hệ thống liệt kê các món đang Chờ của món này để nhân viên huỷ (U009).<br>5a. Bấm nhầm "Xong": nhân viên mở mục "Vừa xong" và đưa món về Đang làm trong vòng 10 phút.<br>2a. Hai nhân viên cùng đổi một món: hệ thống chỉ nhận thay đổi hợp lệ đến trước, người đến sau nhận thông báo "món đã được cập nhật".<br>3a. Mất kết nối: hiển thị cảnh báo, tự nối lại và tải lại danh sách.<br>4b. Có nguyên liệu trở lại: nhân viên bấm "Còn món", khách gọi được món đó. |
| Ràng buộc phi chức năng | Đơn mới hiện trên màn hình bếp trong 3 giây. Chỉ vai trò bếp được đổi trạng thái món. |

#### 4.2.9. U009 - Huỷ món

| Use case ID | **U009** |
|---|---|
| Tên use case | Huỷ món |
| Tóm tắt | Nhân viên huỷ một món khi khách đổi ý hoặc món hết nguyên liệu. Chỉ huỷ được món còn ở trạng thái Chờ. |
| Tác nhân | Nhân viên bếp, Thu ngân |
| Điều kiện tiên quyết | Món đang ở trạng thái Chờ. Phiên đang Đang phục vụ. |
| Kết quả | Món ở trạng thái Huỷ, không tính vào tổng tiền. Khách thấy món bị huỷ. |
| Kịch bản chính | 1. Nhân viên chọn món trong màn hình bếp, hoặc trong màn hình xem đơn của bàn (thu ngân).<br>2. Nhân viên bấm "Huỷ món".<br>3. Nhân viên chọn hoặc nhập lý do.<br>4. Nhân viên xác nhận.<br>5. Hệ thống đổi món sang Huỷ, ghi người huỷ, lý do, thời điểm và trừ món khỏi tổng tiền.<br>6. Hệ thống báo cho khách của bàn. |
| Kịch bản phụ | 1a. Món đã ở trạng thái Đang làm hoặc Xong: hệ thống không cho huỷ. Nhân viên xử lý trực tiếp với khách ngoài hệ thống.<br>1b. Phiên đã chốt đơn: thu ngân cần mở lại phiên (U011, 3c) trước khi huỷ. |
| Ràng buộc phi chức năng | Mọi lần huỷ đều được ghi lại để kiểm tra sau. |

#### 4.2.10. U010 - Chốt đơn và thanh toán

| Use case ID | **U010** |
|---|---|
| Tên use case | Chốt đơn và thanh toán |
| Tóm tắt | Khách xác nhận ngừng gọi món, xem tổng tiền và chọn trả tiền mặt hoặc chuyển khoản bằng mã QR ngân hàng. |
| Tác nhân | Khách |
| Điều kiện tiên quyết | Thiết bị đã vào bàn. Phiên đang Đang phục vụ. Có ít nhất một món chưa huỷ. |
| Kết quả | Phiên chuyển sang Đã chốt, bàn sang Chờ thanh toán, hoá đơn được tạo. Khách có mã QR hoặc đang chờ trả tiền mặt tại quầy. |
| Kịch bản chính | 1. Khách bấm "Chốt đơn và thanh toán".<br>2. Hệ thống hiển thị tổng tiền tạm và cảnh báo sau khi chốt sẽ không gọi thêm được.<br>3. Khách xác nhận.<br>4. Hệ thống đổi phiên sang Đã chốt, bàn sang Chờ thanh toán và tạo hoá đơn gộp các món chưa huỷ, tính theo giá lúc đặt.<br>5. Khách chọn hình thức thanh toán. Với chuyển khoản, tiếp tục bước 6; với tiền mặt, sang 5a.<br>6. Hệ thống tạo mã QR VietQR chứa tài khoản của quán, số tiền và mã hoá đơn, rồi hiển thị cùng tổng tiền.<br>7. Khách quét QR bằng ứng dụng ngân hàng và chuyển khoản.<br>8. Khách bấm "Tôi đã chuyển khoản". Màn hình hiển thị "Chờ thu ngân xác nhận" và thu ngân thấy bàn này được đánh dấu nổi bật. |
| Kịch bản phụ | 1a. Còn món đang Chờ hoặc Đang làm: vẫn cho chốt, hệ thống nhắc "còn món chưa xong" và tính tiền cả các món đó.<br>3a. Khách bấm "Quay lại": phiên vẫn Đang phục vụ.<br>4a. Có đơn đang gửi cùng lúc với lệnh chốt: server xử lý lần lượt, đơn đến sau khi phiên đã chốt bị từ chối theo U004 (6a).<br>5a. Khách chọn "Tiền mặt": hiển thị "Vui lòng thanh toán tại quầy", bàn vào danh sách chờ thu của thu ngân, đánh dấu tiền mặt.<br>6a. Quán chưa cấu hình tài khoản nhận tiền: không tạo QR, chỉ cho chọn tiền mặt. |
| Ràng buộc phi chức năng | Tổng tiền bằng tổng của số lượng nhân giá lúc đặt. Việc chốt đơn và tạo hoá đơn nằm trong một giao dịch CSDL. Hiển thị QR trong 3 giây. |

#### 4.2.11. U011 - Xác nhận thanh toán và đóng bàn

| Use case ID | **U011** |
|---|---|
| Tên use case | Xác nhận thanh toán và đóng bàn |
| Tóm tắt | Thu ngân kiểm tra đã nhận tiền, xác nhận thanh toán. Hệ thống đóng phiên, xoá mã cũ và đưa bàn về Trống. |
| Tác nhân | Thu ngân |
| Điều kiện tiên quyết | Thu ngân đã đăng nhập (U014). Bàn đang Chờ thanh toán. |
| Kết quả | Hoá đơn ở trạng thái Đã thanh toán. Phiên Đã đóng, mã và token bị thu hồi, bàn Trống. |
| Kịch bản chính | 1. Thu ngân mở danh sách bàn và thấy bàn Chờ thanh toán, kèm hình thức khách đã chọn.<br>2. Thu ngân mở chi tiết hoá đơn (món, số lượng, giá, tổng).<br>3. Thu ngân kiểm tra đã nhận tiền: nhận tiền mặt, hoặc đối chiếu tin nhắn ngân hàng theo số tiền và mã hoá đơn.<br>4. Thu ngân bấm "Xác nhận đã nhận tiền". Hình thức thanh toán mặc định là hình thức khách đã chọn.<br>5. Hệ thống ghi hoá đơn Đã thanh toán, người xác nhận, hình thức, thời điểm. Phiên chuyển Đã đóng, mã và token bị thu hồi, bàn về Trống.<br>6. Màn hình của khách chuyển sang lời cảm ơn. |
| Kịch bản phụ | 3a. Chưa thấy tiền: thu ngân không xác nhận. Hoá đơn vẫn Chờ thanh toán và bàn không tự đóng.<br>3b. Khách chuyển thiếu hoặc thừa: thu ngân xử lý trực tiếp với khách. Hệ thống không ghi nhận thanh toán một phần, chỉ xác nhận khi đủ.<br>3c. Khách muốn gọi thêm trước khi thu ngân xác nhận: thu ngân bấm "Mở lại phiên". Nếu khách đã bấm "Tôi đã chuyển khoản", hệ thống cảnh báo và thu ngân phải xác nhận cảnh báo mới mở lại được. Hoá đơn tạm bị huỷ, phiên và bàn về Đang phục vụ, khách gọi thêm được. Sau đó khách chốt lại, hệ thống tạo hoá đơn mới và thu ngân đối chiếu khoản đã chuyển với hoá đơn mới.<br>4a. Hai thu ngân cùng xác nhận: chỉ lần đầu thành công, người sau nhận thông báo hoá đơn đã thanh toán.<br>4b. Khách trả khác hình thức đã chọn (ví dụ chọn chuyển khoản nhưng trả tiền mặt): thu ngân đổi hình thức trước khi xác nhận, hệ thống ghi lại việc đổi. |
| Ràng buộc phi chức năng | Chỉ vai trò thu ngân được xác nhận thanh toán. Hệ thống không tự đóng bàn khi chưa có xác nhận. Mọi xác nhận được ghi lại. |

#### 4.2.12. U012 - Quản lý thực đơn

| Use case ID | **U012** |
|---|---|
| Tên use case | Quản lý thực đơn |
| Tóm tắt | Quản lý thêm, sửa, ẩn món và nhập thông tin món bằng từng ngôn ngữ. Thông tin này cũng là dữ liệu cho AI. |
| Tác nhân | Quản lý |
| Điều kiện tiên quyết | Quản lý đã đăng nhập (U014). |
| Kết quả | Thực đơn được cập nhật và khách thấy thay đổi ở lần tải kế tiếp. |
| Kịch bản chính | 1. Quản lý mở "Quản lý thực đơn".<br>2. Hệ thống hiển thị danh sách món, có tìm kiếm và lọc theo danh mục.<br>3. Quản lý bấm "Thêm món" hoặc chọn một món để sửa.<br>4. Quản lý chọn danh mục, nhập tên, mô tả, nguyên liệu chính bằng tiếng Việt và tiếng Anh, giá, ảnh, thẻ vị, mức cay, chế độ ăn phù hợp.<br>5. Quản lý bấm "Lưu".<br>6. Hệ thống kiểm tra hợp lệ, lưu và hiển thị món cho khách. |
| Kịch bản phụ | 5a. Thiếu trường bắt buộc (tên tiếng Việt, giá, danh mục) hoặc giá nhỏ hơn hoặc bằng 0: báo lỗi từng trường.<br>5b. Thiếu bản tiếng Anh: vẫn lưu, cảnh báo món sẽ hiện tiếng Việt khi khách chọn tiếng Anh.<br>3a. Ẩn hoặc hiện món: món ẩn không hiện cho khách, đơn cũ không đổi.<br>3b. Đổi giá: chỉ áp dụng cho đơn mới, đơn và hoá đơn đã có giữ giá cũ.<br>3c. Bật "Hết món" hoặc "Còn món" thủ công.<br>3d. Món đã từng nằm trong đơn: không xoá hẳn, chỉ cho ẩn.<br>3e. Món chưa từng nằm trong đơn: quản lý có thể xoá hẳn.<br>3f. Tạo, sửa hoặc xoá danh mục: tên danh mục nhập bằng tiếng Việt và tiếng Anh, danh mục còn món thì không xoá được. |
| Ràng buộc phi chức năng | Chỉ vai trò quản lý gọi được các API này, kiểm tra ở backend. |

#### 4.2.13. U013 - Quản lý bàn, mã QR và tài khoản nhận tiền

| Use case ID | **U013** |
|---|---|
| Tên use case | Quản lý bàn, mã QR và tài khoản nhận tiền |
| Tóm tắt | Quản lý tạo bàn, lấy mã QR để in dán lên bàn và nhập tài khoản ngân hàng dùng để tạo QR thanh toán. |
| Tác nhân | Quản lý |
| Điều kiện tiên quyết | Quản lý đã đăng nhập (U014). |
| Kết quả | Mỗi bàn có một mã QR riêng. Tài khoản nhận tiền được lưu để tạo QR thanh toán. |
| Kịch bản chính | 1. Quản lý mở "Quản lý bàn".<br>2. Quản lý bấm "Thêm bàn" và nhập tên bàn, khu vực.<br>3. Hệ thống tạo bàn và sinh mã QR chứa đường dẫn kèm mã bàn.<br>4. Quản lý xem và tải ảnh QR để in.<br>5. Quản lý mở "Tài khoản nhận tiền", nhập ngân hàng, số tài khoản, tên chủ tài khoản và lưu. |
| Kịch bản phụ | 2a. Trùng tên bàn: báo lỗi.<br>3a. Quản lý nghi QR bị lộ và bấm "Tạo lại QR": đường dẫn mới được tạo, QR cũ ngừng dùng. Chỉ làm được khi bàn đang Trống, nếu không hệ thống từ chối để khách đang ngồi không bị mất đường dẫn.<br>4a. Xoá bàn đang phục vụ hoặc chờ thanh toán: hệ thống từ chối.<br>4b. Xoá bàn đã từng có hoá đơn: bàn chuyển sang ngừng sử dụng, vẫn giữ lịch sử hoá đơn.<br>5a. Số tài khoản sai định dạng: báo lỗi.<br>5b. Đổi tài khoản khi đang có hoá đơn chờ thanh toán: các hoá đơn đó vẫn dùng tài khoản cũ. |
| Ràng buộc phi chức năng | Thông tin tài khoản ngân hàng chỉ quản lý được xem và sửa. |

#### 4.2.14. U014 - Đăng nhập và phân quyền

| Use case ID | **U014** |
|---|---|
| Tên use case | Đăng nhập và phân quyền |
| Tóm tắt | Nhân viên đăng nhập và chỉ thấy, chỉ dùng được các chức năng đúng với vai trò của mình. |
| Tác nhân | Nhân viên bếp, Thu ngân, Quản lý |
| Điều kiện tiên quyết | Nhân viên đã có tài khoản và không bị khoá. |
| Kết quả | Nhân viên vào màn hình đúng vai trò. |
| Kịch bản chính | 1. Nhân viên mở trang đăng nhập.<br>2. Nhân viên nhập tên đăng nhập và mật khẩu.<br>3. Hệ thống kiểm tra thông tin.<br>4. Hệ thống tạo phiên làm việc và chuyển tới màn hình theo vai trò: bếp, thu ngân hoặc quản lý. |
| Kịch bản phụ | 3a. Sai tên hoặc mật khẩu: báo lỗi chung, không nói rõ cái nào sai.<br>3b. Sai 5 lần liên tiếp: tạm khoá đăng nhập tài khoản đó vài phút, tự mở lại khi hết thời gian.<br>3c. Tài khoản bị quản lý khoá: báo liên hệ quản lý. Tài khoản đang bị tạm khoá do sai mật khẩu: báo thời gian còn lại.<br>4a. Nhân viên gọi một API không thuộc quyền của mình: hệ thống từ chối. Việc kiểm tra quyền nằm ở backend, không chỉ ẩn nút trên giao diện.<br>4b. Quá 8 giờ không thao tác (cấu hình được): phiên làm việc hết hạn, yêu cầu đăng nhập lại.<br>4c. Nhân viên đăng nhập bằng mật khẩu ban đầu hoặc mật khẩu vừa được đặt lại: hệ thống yêu cầu đổi mật khẩu trước khi vào. |
| Ràng buộc phi chức năng | Mật khẩu lưu dưới dạng băm. Dùng HTTPS khi triển khai công khai. |

#### 4.2.15. U015 - Quản lý tài khoản nhân viên

| Use case ID | **U015** |
|---|---|
| Tên use case | Quản lý tài khoản nhân viên |
| Tóm tắt | Quản lý tạo tài khoản cho nhân viên, gán vai trò, đặt lại mật khẩu và khoá hoặc mở khoá tài khoản khi cần. |
| Tác nhân | Quản lý |
| Điều kiện tiên quyết | Quản lý đã đăng nhập (U014). |
| Kết quả | Nhân viên có tài khoản với vai trò đã gán hoặc bị khoá truy cập. |
| Kịch bản chính | 1. Quản lý mở "Tài khoản nhân viên".<br>2. Quản lý bấm "Thêm tài khoản", nhập tên đăng nhập, họ tên, mật khẩu ban đầu và chọn vai trò (bếp, thu ngân, quản lý).<br>3. Hệ thống kiểm tra và lưu, mật khẩu được băm.<br>4. Quản lý có thể đổi vai trò, đặt lại mật khẩu, khoá hoặc mở khoá tài khoản. |
| Kịch bản phụ | 3a. Tên đăng nhập đã tồn tại: báo lỗi.<br>3b. Mật khẩu quá ngắn (dưới 8 ký tự): báo lỗi.<br>4a. Quản lý khoá hoặc đổi vai trò của tài khoản quản lý cuối cùng khiến hệ thống không còn tài khoản quản lý nào: hệ thống từ chối. |
| Ràng buộc phi chức năng | Chỉ quản lý được thao tác. Backend đọc vai trò và trạng thái tài khoản từ CSDL ở mỗi yêu cầu, nên đổi vai trò hoặc khoá tài khoản có hiệu lực ngay. |

## 5. Bản mẫu (Prototype)

Các wireframe dưới đây vẽ bằng ký tự, thể hiện bố cục và các thành phần chính của từng màn hình. Màn hình của khách (M01 đến M07) vẽ theo chiều rộng điện thoại, màn hình nhân viên (M08 đến M14) rộng hơn. Mỗi wireframe ghi rõ use case mà nó phục vụ. Mỗi wireframe là một ảnh chụp ở một thời điểm khác nhau trong buổi phục vụ, nên dữ liệu mẫu giữa các màn hình (ví dụ Bàn 05 ở M02, M08, M09) không nhất thiết cùng một lúc.

### 5.1. Màn hình của khách

**M01. Khách - Thực đơn** (use case: U001, U006, U007)

```
┌───────────────────────────────────────────┐
│ Thực đơn - Bàn 05            [VI | EN]    │
├───────────────────────────────────────────┤
│ [ Gợi ý cho tôi (AI) ]                    │
│ Danh mục: [Món chính] Đồ uống Tráng miệng │
├───────────────────────────────────────────┤
│ ┌──────┐ Bún bò Huế            45.000đ    │
│ │ ảnh  │ Cay vừa | nước dùng đậm đà       │
│ └──────┘ [ + Thêm ]  [ Hỏi AI ]           │
│ ┌──────┐ Gỏi cuốn tôm thịt     30.000đ    │
│ │ ảnh  │ Không cay | ăn lạnh              │
│ └──────┘ [ + Thêm ]  [ Hỏi AI ]           │
│ ┌──────┐ Canh chua cá          55.000đ    │
│ │ ảnh  │ Chua nhẹ | có nước               │
│ └──────┘ [ + Thêm ]  [ Hỏi AI ]           │
│ ┌──────┐ Cơm sườn nướng        50.000đ    │
│ │ ảnh  │ HẾT MÓN                          │
│ └──────┘                                  │
├───────────────────────────────────────────┤
│ [ Giỏ hàng (2) ]        [ Gọi món ]       │
└───────────────────────────────────────────┘
```

**M02. Khách - Nhập mã vào bàn** (use case: U003)

```
┌────────────────────────────────────────┐
│ Vào bàn 05                             │
├────────────────────────────────────────┤
│                                        │
│ Nhập mã do nhân viên đưa:              │
│                                        │
│    [ 7 ] [ 3 ] [ 1 ] [ _ ] [ _ ] [ _ ] │
│                                        │
│ Sai 1 lần. Bạn còn 4 lần thử.          │
│                                        │
│         [ Xác nhận ]                   │
│                                        │
│ Chưa có mã? Vui lòng gọi nhân viên.    │
└────────────────────────────────────────┘
```

**M03. Khách - Giỏ hàng và ghi chú** (use case: U004)

```
┌────────────────────────────────────────┐
│ Giỏ hàng - Bàn 05                      │
├────────────────────────────────────────┤
│ Bún bò Huế                  45.000đ    │
│   Ghi chú: [ ít cay, không hành ]      │
│   (18/200 ký tự)                       │
│   [ - ]  1  [ + ]          [ Xoá ]     │
├────────────────────────────────────────┤
│ Gỏi cuốn tôm thịt           30.000đ    │
│   Ghi chú: [                      ]    │
│   [ - ]  1  [ + ]          [ Xoá ]     │
├────────────────────────────────────────┤
│ Tạm tính:                   75.000đ    │
│                                        │
│         [ Gửi đơn ]                    │
└────────────────────────────────────────┘
```

**M04. Khách - Gợi ý món bằng AI** (use case: U006)

```
┌─────────────────────────────────────────┐
│ Gợi ý cho tôi                           │
├─────────────────────────────────────────┤
│ Khẩu vị: [x] Cay  [ ] Ngọt  [x] Chua    │
│           [ ] Mặn                       │
│ Chế độ ăn: (x) Không  ( ) Ăn chay       │
│ Ngân sách mỗi món: [ 60.000 ] đ         │
│ Ghi thêm: [ muốn món có nước nóng    ]  │
│               [ Gợi ý ]                 │
├─────────────────────────────────────────┤
│ 1. Bún bò Huế               45.000đ     │
│    Vì: cay vừa, có nước, đúng ngân sách │
│    [ Thêm vào giỏ ]  [ Hỏi AI ]         │
│ 2. Canh chua cá             55.000đ     │
│    Vì: vị chua, có nước, đúng ngân sách │
│    [ Thêm vào giỏ ]  [ Hỏi AI ]         │
│ Gợi ý không thay thế thông tin dị ứng.  │
└─────────────────────────────────────────┘
```

**M05. Khách - Hỏi đáp về món** (use case: U007)

```
┌──────────────────────────────────────────┐
│ Hỏi AI - Bún bò Huế                      │
├──────────────────────────────────────────┤
│ [Món là gì?] [Vị ra sao?] [Nguyên liệu?] │
│ [Cay mức nào?] [Ăn thế nào?]             │
├──────────────────────────────────────────┤
│ Bạn: Món này có cay không?               │
│                                          │
│ AI: Món có mức cay vừa. Nước dùng đậm    │
│     đà, ăn kèm bún và thịt bò.           │
│                                          │
│ [ Nhập câu hỏi (tối đa 300 ký tự) ]      │
│                           [ Gửi ]        │
│ Hỏi về dị ứng: vui lòng hỏi nhân viên.   │
└──────────────────────────────────────────┘
```

**M06. Khách - Đơn của bàn và chốt đơn** (use case: U005, U010)

```
┌────────────────────────────────────────┐
│ Đơn của bàn 05                         │
├────────────────────────────────────────┤
│ Bún bò Huế x1             [Đang làm]   │
│   Ghi chú: ít cay, không hành          │
│ Gỏi cuốn tôm thịt x1      [Xong]       │
│ Trà đá x2                 [Chờ]        │
│ Cơm sườn nướng x1         [Huỷ]        │
│   Lý do: hết nguyên liệu               │
├────────────────────────────────────────┤
│ Tạm tính (không gồm món huỷ): 85.000đ  │
│                                        │
│ [ Gọi thêm món ]   [ Chốt đơn ]        │
└────────────────────────────────────────┘
```

**M07. Khách - Thanh toán** (use case: U010)

```
┌────────────────────────────────────────┐
│ Thanh toán - Bàn 05                    │
├────────────────────────────────────────┤
│ Hoá đơn: HD0123      Tổng: 85.000đ     │
│ ( ) Tiền mặt    (x) Chuyển khoản       │
│                                        │
│         ┌────────────────┐             │
│         │ ## .. ## . ## │              │
│         │ .. ## .. # .. │              │
│         │ ## . ## .. ## │              │
│         └────────────────┘             │
│ Quét bằng ứng dụng ngân hàng.          │
│ Nội dung chuyển khoản: HD0123          │
│                                        │
│ [ Tôi đã chuyển khoản ]                │
│ Trạng thái: chờ thu ngân xác nhận      │
└────────────────────────────────────────┘
```

### 5.2. Màn hình của nhân viên

**M08. Nhân viên bếp - Màn hình bếp** (use case: U008, U009)

```
┌───────────────────────────────────────────────────────────────┐
│ Màn hình bếp          Kết nối: tốt   [ Hết/Còn món ]          │
├───────────────────────────────────────────────────────────────┤
│ [ Đang xử lý ]  [ Vừa xong ]                                  │
├───────────────────────────────────────────────────────────────┤
│ MỚI  Bàn 05  14:02  Bún bò Huế x1      [ Bắt đầu ]            │
│      Ghi chú: ÍT CAY, KHÔNG HÀNH         [ Huỷ ]              │
├───────────────────────────────────────────────────────────────┤
│      Bàn 02  13:58  Gỏi cuốn x2 (Đang làm)  [ Xong ]          │
├───────────────────────────────────────────────────────────────┤
│      Bàn 07  13:55  Cơm sườn x1         [ Bắt đầu ]           │
│      Ghi chú: thêm trứng ốp la           [ Huỷ ]              │
└───────────────────────────────────────────────────────────────┘
```

**M09. Thu ngân - Danh sách bàn** (use case: U002, U011)

```
┌──────────────────────────────────────────────────────────────┐
│ Danh sách bàn                       [ Làm mới ]              │
├──────────────────────────────────────────────────────────────┤
│ Bàn 01  [Trống]                       [ Mở bàn ]             │
│ Bàn 02  [Đang phục vụ]  Mã: 482915                           │
│                        [ Xem đơn ]  [ Cấp mã mới ]           │
│ Bàn 05  [Chờ thanh toán] Chuyển khoản, khách báo đã chuyển   │
│                                       [ Xem hoá đơn ]        │
│ Bàn 07  [Đang phục vụ]  Mã: 205873                           │
│                        [ Xem đơn ]  [ Cấp mã mới ]           │
│ Bàn 09  [Chờ thanh toán] Tiền mặt     [ Xem hoá đơn ]        │
└──────────────────────────────────────────────────────────────┘
```

**M10. Thu ngân - Hoá đơn của bàn** (use case: U011, U009)

```
┌──────────────────────────────────────────┐
│ Hoá đơn HD0123 - Bàn 05                  │
├──────────────────────────────────────────┤
│ Bún bò Huế        x1   45.000đ   [ Huỷ ] │
│ Gỏi cuốn tôm thịt x1   30.000đ   [ Huỷ ] │
│ Trà đá            x2   10.000đ   [ Huỷ ] │
│ (Cơm sườn nướng x1 - đã huỷ, không tính) │
├──────────────────────────────────────────┤
│ Tổng cộng:                  85.000đ      │
│ Hình thức: Chuyển khoản     [ Đổi ]      │
│ (khách báo đã chuyển lúc 14:20)          │
│                                          │
│ [ Xác nhận đã nhận tiền ]                │
│ [ Mở lại phiên ]                         │
└──────────────────────────────────────────┘
```

**M11. Quản lý - Thêm hoặc sửa món** (use case: U012)

```
┌──────────────────────────────────────────────┐
│ Thêm hoặc sửa món                            │
├──────────────────────────────────────────────┤
│ Danh mục:        [ Món chính         v ]     │
│ Tên (Việt):      [ Bún bò Huế          ]     │
│ Tên (Anh):       [ Hue beef noodle soup ]    │
│ Mô tả (Việt):    [ Bún nước dùng sả, ớt ]    │
│ Mô tả (Anh):     [ Spicy lemongrass...  ]    │
│ Nguyên liệu (Việt): [ bún, bò, giò, sả   ]   │
│ Nguyên liệu (Anh):  [ noodles, beef, pork  ] │
│ Giá:             [ 45000 ] đ                 │
│ Ảnh:             [ Chọn ảnh ]                │
│ Thẻ vị:  [x] Cay [ ] Ngọt [ ] Chua [x] Mặn   │
│ Mức cay: ( ) 0  ( ) 1  (x) 2  ( ) 3          │
│ Chế độ ăn phù hợp: [ ] Ăn chay               │
│ Hiển thị:   (x) Hiện  ( ) Ẩn                 │
│ Tình trạng: (x) Còn   ( ) Hết                │
│         [ Lưu ]    [ Huỷ ]                   │
└──────────────────────────────────────────────┘
```

**M12. Quản lý - Bàn, QR và tài khoản nhận tiền** (use case: U013)

```
┌────────────────────────────────────────────────────┐
│ Quản lý bàn                                        │
├────────────────────────────────────────────────────┤
│ [ + Thêm bàn ]                                     │
│ Bàn 01  Khu A  [ Tải QR ] [ Tạo lại QR ] [ Sửa ]   │
│ Bàn 02  Khu A  [ Tải QR ] [ Tạo lại QR ] [ Sửa ]   │
│ Bàn 03  Khu B  [ Tải QR ] [ Tạo lại QR ] [ Xoá ] │
├────────────────────────────────────────────────────┤
│ Tài khoản nhận tiền                                │
│ Ngân hàng:        [ ........................ ]     │
│ Số tài khoản:     [ ........................ ]     │
│ Tên chủ tài khoản: [ ....................... ]     │
│                             [ Lưu ]                │
└────────────────────────────────────────────────────┘
```

**M13. Nhân viên - Đăng nhập** (use case: U014)

```
┌────────────────────────────────────────┐
│ Đăng nhập nhân viên                    │
├────────────────────────────────────────┤
│                                        │
│ Tên đăng nhập: [                    ]  │
│ Mật khẩu:      [ ********           ]  │
│                                        │
│         [ Đăng nhập ]                  │
│                                        │
└────────────────────────────────────────┘
```

**M14. Quản lý - Tài khoản nhân viên** (use case: U015)

```
┌────────────────────────────────────────────────┐
│ Tài khoản nhân viên                            │
├────────────────────────────────────────────────┤
│ [ + Thêm tài khoản ]                           │
│ thungan01  Nguyễn A  [Thu ngân v]  [ Khoá ]    │
│ bep01      Trần B    [Bếp       v]  [ Khoá ]   │
│ quanly     Lê C      [Quản lý   v]             │
│ Chọn tài khoản: [ thungan01 v ]                │
│ [ Đặt lại mật khẩu ]  [ Mở khoá ]              │
└────────────────────────────────────────────────┘
```
