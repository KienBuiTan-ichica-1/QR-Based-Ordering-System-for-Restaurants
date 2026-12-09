# Project Proposal: QR-Based Table and Order Management System with AI Dish Advisor for Restaurants

Môn: Nhập môn Công nghệ phần mềm. Quy trình: Waterfall.

## 1. Bảng đánh giá thành viên

| MSSV | Họ tên | % đóng góp (tối đa 100%) | Chữ ký |
|---|---|---|---|
| 24120349 | Bùi Tấn Kiên | 100% | Kiên |
| 24120258 | Nguyễn Hoàng Kỳ Anh | 100% | Anh |
| 24120407 | Nguyễn Dương Hoàng Phi | 100% | Phi |
| 24120314 | Nguyễn Minh Hoàng | 100% | Hoàng |

## 2. Phát biểu bài toán sơ lược

Ở các quán ăn nhỏ, nhân viên thường ghi order ra giấy rồi chạy xuống bếp. Cách này hay ghi sai hoặc thất lạc đơn, bếp không biết đơn nào đến trước, và khách muốn gọi thêm món thì phải đợi nhân viên rảnh. Giờ đông khách thì quán thiếu người nên tình trạng còn tệ hơn. Ngoài ra, khách mới đến lần đầu thường khó chọn món khi thực đơn dài mà không ai tư vấn, và khách nước ngoài không đọc được thực đơn chỉ có tiếng Việt.

Nhóm làm một web app để giải quyết các việc đó. Khách quét mã QR dán trên bàn để xem thực đơn. Khi khách ngồi vào, thu ngân mở bàn và đưa một mã truy cập. Khách nhập mã này để gọi món trên điện thoại, có thể ghi chú riêng cho từng món (ví dụ ít cay, không hành). Đơn đến thẳng màn hình bếp, ghi chú nằm ngay cạnh món. Khách chưa biết chọn gì có thể nhập khẩu vị để AI gợi ý, hoặc hỏi AI về một món chưa biết. Ăn xong, khách tự chốt đơn trên điện thoại, hệ thống gộp các đơn của bàn thành một hoá đơn và hiện mã QR chuyển khoản, hoặc khách chọn trả tiền mặt. Thu ngân xác nhận đã nhận tiền thì bàn được đóng. Quản lý lo phần thực đơn và bàn.

Phần mềm có bốn nhóm người dùng: khách, nhân viên bếp, thu ngân và quản lý.

**Môi trường hoạt động**
- Khách dùng trình duyệt trên điện thoại (Chrome, Safari), không cần cài ứng dụng.
- Nhân viên dùng trình duyệt trên máy tính bảng hoặc máy tính ở bếp và quầy.
- Server chạy trên máy chủ Windows (Windows Server), có kết nối Internet.

**Ràng buộc thiết kế và triển khai**
- Web app, ưu tiên hiển thị tốt trên điện thoại.
- Frontend dùng React, backend dùng Node.js (Express), cơ sở dữ liệu PostgreSQL. Đơn mới và trạng thái món được cập nhật thời gian thực bằng WebSocket (Socket.IO).
- Thanh toán bằng tiền mặt hoặc chuyển khoản. Với chuyển khoản, hệ thống tạo mã QR theo chuẩn VietQR, có sẵn số tiền và mã hoá đơn. Nhóm không tích hợp cổng thanh toán và không tự đối soát với ngân hàng, nên thu ngân xác nhận đã nhận tiền bằng tay.
- AI gợi ý món dùng mô hình ngôn ngữ lớn (LLM) qua API bên ngoài, nên server cần có Internet. Nếu dịch vụ AI lỗi, khách vẫn gọi món và thanh toán bình thường.
- Giao diện khách và thực đơn có tiếng Việt và tiếng Anh. Giao diện nhân viên chỉ có tiếng Việt.
- Phạm vi một quán, một chi nhánh.
- Tài liệu viết bằng markdown kèm html, mã nguồn quản lý bằng Git.

**Ngoài phạm vi:** quản lý kho, nhân sự và lương, đặt bàn trước, giao hàng, khuyến mãi, thống kê doanh thu, tự động đối soát thanh toán, huấn luyện mô hình AI riêng, ngôn ngữ ngoài tiếng Việt và tiếng Anh, tài khoản khách hàng, ứng dụng mobile riêng.

**Hai tình huống sử dụng thực tế**

1. Trưa đông, nhóm bốn bạn sinh viên ngồi vào bàn. Thu ngân mở bàn và đưa mã, cả nhóm quét QR rồi nhập mã. Một bạn chưa biết một món nên hỏi AI, sau đó gọi món kèm ghi chú "ít cay, không hành". Ăn xong, một bạn chốt đơn và quét QR chuyển khoản.
2. Giờ cao điểm buổi tối, bếp thấy đơn theo thứ tự đến, ghi chú nằm ngay cạnh món. Thu ngân thấy bàn nào đang chờ thanh toán, nhận tiền rồi bấm xác nhận. Bàn về trạng thái trống và mã cũ bị xoá. Nếu ai đó quét lại QR của bàn đó sau khi khách đã về thì không gọi món được.

**Giải pháp hiện có**

- Sapo FnB (QR Order): khách quét QR để xem thực đơn, gọi món, gọi nhân viên và yêu cầu thanh toán. Đây là phần mềm quản lý nhà hàng đầy đủ, nhiều tính năng hơn nhiều so với dự án này.
- iPOS O2O: khách quét QR gọi món mà không cần cài ứng dụng, đơn đồng bộ tới bếp và thu ngân, có gợi ý món bán chạy và combo.
- Gofodi: có menu điện tử, gọi món bằng QR và tạo QR thanh toán theo hoá đơn.

**Điểm khác biệt**

Qua tài liệu giới thiệu của các sản phẩm trên (nhóm chưa dùng thử), nhóm thấy dự án khác ở ba điểm. Thứ nhất, AI gợi ý theo khẩu vị của từng khách và trả lời về món chưa biết bằng tiếng Việt hoặc tiếng Anh. Thứ hai, mỗi lượt khách có một mã truy cập riêng, nên người ngoài quét QR cũng không gọi món được. Thứ ba, hệ thống gọn, dành cho một quán và tự triển khai trên máy chủ riêng.

## 3. Giải pháp đề xuất

### 3.1. Phần mềm

#### 3.1.1. Danh sách các chức năng phần mềm

Bảng câu chuyện người dùng:

| Nhu cầu | Yêu cầu |
|---|---|
| Là khách, tôi muốn quét QR ở bàn để xem thực đơn bằng tiếng Việt hoặc tiếng Anh mà không cần tải ứng dụng | Xem thực đơn qua QR, đa ngôn ngữ |
| Là thu ngân, tôi muốn mở bàn khi khách ngồi vào và đưa cho khách mã truy cập, để chỉ người của bàn đó gọi được món | Mở bàn, cấp mã truy cập |
| Là khách, tôi muốn nhập mã của bàn, chọn món, ghi chú riêng cho từng món (ít cay, không hành) rồi gửi đơn, và gọi thêm khi đang ăn | Gọi món, ghi chú, gọi thêm |
| Là khách, tôi muốn biết món của mình đang chờ, đang làm hay đã xong | Theo dõi trạng thái món |
| Là khách, tôi muốn khai báo khẩu vị để được gợi ý món phù hợp, và hỏi AI về món tôi chưa biết | Gợi ý và hỏi đáp món bằng AI |
| Là nhân viên bếp, tôi muốn thấy đơn mới ngay theo thứ tự, kèm ghi chú của khách cạnh món, rồi cập nhật trạng thái và báo hết món | Nhận đơn thời gian thực, cập nhật trạng thái |
| Là khách, tôi muốn chốt đơn, thấy tổng tiền và mã QR ngân hàng để trả ngay, hoặc chọn trả tiền mặt | Chốt đơn, thanh toán QR hoặc tiền mặt |
| Là thu ngân, tôi muốn thấy bàn nào đang chờ thanh toán và xác nhận đã nhận tiền để đóng bàn cho khách mới | Xác nhận thanh toán, đóng bàn |
| Là quản lý, tôi muốn thêm, sửa, ẩn món, đổi giá, nhập mô tả và thẻ vị cho món theo từng ngôn ngữ, và tạo QR cho từng bàn | Quản lý thực đơn, bàn, QR |
| Là nhân viên, tôi muốn đăng nhập để chỉ thấy chức năng thuộc vai trò của mình | Đăng nhập, phân quyền |
| Là khách, tôi muốn gửi đơn và nhận phản hồi trong vòng 3 giây | Phản hồi nhanh |

Năm chức năng chính và quy định liên quan:

| # | Chức năng | Quy định |
|---|---|---|
| 1 | Gọi món qua QR theo bàn | Mỗi bàn có một mã QR riêng. Ai cũng xem được thực đơn và hỏi AI, nhưng muốn gọi món thì bàn phải được mở: thu ngân mở bàn, hệ thống tạo mã ngẫu nhiên 6 chữ số, thu ngân đưa mã cho khách. Cả nhóm ngồi cùng bàn dùng chung một mã, gọi vào cùng một phiên và thấy món của cả bàn. Nhập sai quá 5 lần thì bị khoá vài phút. Món đã ẩn hoặc hết thì không gọi được. Ghi chú cho mỗi món tối đa 200 ký tự và không làm đổi giá. Số món mỗi đơn và số đơn gửi mỗi phút đều có giới hạn. Khách tự chọn tiếng Việt hoặc tiếng Anh, món chưa có bản tiếng Anh sẽ hiện bản tiếng Việt. |
| 2 | Xử lý đơn ở bếp theo thời gian thực | Món có bốn trạng thái: chờ, đang làm, xong, huỷ. Chỉ huỷ được món còn ở trạng thái chờ, và do nhân viên huỷ. Ghi chú của khách hiện ngay cạnh món trên màn hình bếp. |
| 3 | Thanh toán và hoá đơn theo bàn | Khi khách bấm chốt đơn, hệ thống báo là sau đó không gọi thêm được nữa. Khách xác nhận thì hệ thống cộng tiền các món chưa huỷ của cả bàn, rồi khách chọn tiền mặt hoặc chuyển khoản. Nếu chuyển khoản, mã QR có số tiền và mã hoá đơn hiện ngay trên điện thoại khách. Nếu tiền mặt, bàn hiện trong danh sách chờ thu của thu ngân. Khi thu ngân xác nhận đã nhận tiền, phiên đóng, mã truy cập cũ bị xoá và bàn trống chờ khách mới. Trước lúc đó, thu ngân có thể mở lại phiên nếu khách muốn gọi thêm. Hoá đơn tính theo giá lúc khách đặt món, nên đổi giá sau đó không ảnh hưởng hoá đơn cũ. |
| 4 | Quản lý thực đơn, bàn, QR; đăng nhập, phân quyền | Có ba vai trò nhân viên: bếp, thu ngân, quản lý. Chỉ quản lý được sửa thực đơn, giá và bàn. Mỗi món có mô tả, nguyên liệu chính, thẻ vị và mức cay do quản lý nhập (tên và mô tả nhập cho từng ngôn ngữ), AI dùng các thông tin này để gợi ý và tư vấn. |
| 5 | Gợi ý và tư vấn món bằng AI | Khách chọn khẩu vị (cay, ngọt, chua, mặn), chế độ ăn (ví dụ ăn chay) và ngân sách. Server gửi thực đơn đang bán cùng các thông tin này tới dịch vụ AI, nhận lại danh sách món kèm lý do, rồi chỉ giữ những món có trong thực đơn và còn bán. Nếu AI lỗi hoặc trả lời quá chậm, hệ thống lọc món theo thẻ vị. Khách cũng có thể hỏi về món chưa biết (món là gì, vị, nguyên liệu, mức cay, cách ăn). AI chỉ trả lời dựa trên dữ liệu món do quản lý nhập, từ chối câu hỏi ngoài thực đơn, và trả lời bằng ngôn ngữ khách đang chọn. Gợi ý của AI không thay thế thông tin về dị ứng thực phẩm. |

#### 3.1.2. Kiến trúc tổng thể phần mềm

Hệ thống chia ba lớp: giao diện chạy trên trình duyệt, server và cơ sở dữ liệu.

```
 Điện thoại khách        Màn hình bếp / quầy thu ngân / máy quản lý
 (trình duyệt)                     (trình duyệt)
        \                              /
         \----- HTTP + WebSocket ------/
                      |
              Server (Node.js, Express)
              - API gọi món, thực đơn, hoá đơn, QR thanh toán
              - Xác thực và phân quyền
              - Socket.IO đẩy đơn mới / đổi trạng thái
              - Module AI (gợi ý, tư vấn) -> Dịch vụ AI (LLM API, qua Internet)
                      |
               PostgreSQL
```

- **Giao diện khách:** mở từ link trong mã QR (link có mã bàn). Dùng cho chức năng 1 và 5, cùng bước chốt đơn và xem QR thanh toán của chức năng 3.
- **Giao diện nhân viên:** một web app chung, mỗi vai trò thấy màn hình riêng: bếp (chức năng 2), thu ngân (chức năng 3), quản lý (chức năng 4).
- **Server:** xử lý nghiệp vụ, kiểm tra quyền, đọc ghi dữ liệu. Khi có đơn mới hoặc đổi trạng thái món, server đẩy thông báo qua WebSocket tới bếp và khách của bàn đó.
- **Module AI:** nằm trong server. Module ghép thực đơn đang bán (kèm mô tả, nguyên liệu) với khẩu vị hoặc câu hỏi của khách, gửi cho dịch vụ AI, rồi kiểm tra kết quả trước khi hiện cho khách (chức năng 5).
- **Cơ sở dữ liệu:** lưu thực đơn (tên và mô tả theo từng ngôn ngữ), bàn, phiên gọi món, đơn, hoá đơn, tài khoản.

### 3.2. Phần cứng

| Thiết bị | Yêu cầu |
|---|---|
| Điện thoại khách | Có camera quét QR và trình duyệt hiện đại, có mạng |
| Màn hình bếp | Máy tính bảng hoặc máy tính, 1 thiết bị, luôn kết nối mạng |
| Quầy thu ngân | Máy tính hoặc máy tính bảng, 1 thiết bị |
| Máy quản lý | Máy tính hoặc điện thoại của chủ quán |
| Server | Máy chủ Windows (Windows Server), tối thiểu 2 vCPU, 4 GB RAM, 40 GB ổ đĩa |
| Mạng | Wi-Fi ổn định trong quán |
| Máy in hoá đơn | Không bắt buộc |

## 4. Kế hoạch phát triển

Nhóm dùng mô hình Waterfall. Mỗi giai đoạn có thành phẩm cụ thể, và chỉ chuyển sang giai đoạn sau khi nộp xong giai đoạn trước.

| Giai đoạn | Thời gian | Thành phẩm |
|---|---|---|
| Phân tích yêu cầu | 2 tuần | Tài liệu đặc tả yêu cầu: bảng yêu cầu chi tiết, use case, mô tả nghiệp vụ |
| Thiết kế phần mềm | 2 tuần | Tài liệu thiết kế: sơ đồ kiến trúc, thiết kế CSDL, thiết kế API, bản phác giao diện |
| Cài đặt | 6 tuần | Mã nguồn trên Git, bản chạy được của năm chức năng |
| Kiểm thử | 2 tuần | Kế hoạch và ca kiểm thử, báo cáo kết quả, danh sách lỗi và việc sửa |
| Triển khai, bảo trì | 1 tuần | Bản triển khai trên server, hướng dẫn cài đặt và sử dụng |

Trong giai đoạn cài đặt, nhóm làm bốn chức năng đầu trước (gọi món, bếp, thanh toán, quản lý). Chức năng AI làm sau, khi luồng gọi món và thanh toán đã chạy được. Cuối mỗi tuần, nhóm ghép phần đã làm thành một bản chạy chung để phát hiện lỗi sớm.

## 5. Kế hoạch nhân sự và chi phí

### 5.1. Nhân sự

Nhóm có 4 thành viên, mỗi người dành khoảng 8 giờ mỗi tuần.

| Thành viên | Phụ trách | Công việc chung |
|---|---|---|
| Bùi Tấn Kiên (nhóm trưởng) | Chức năng 3: thanh toán, hoá đơn, gồm bước chốt đơn và QR trên giao diện khách; màn hình mở bàn, cấp mã của thu ngân | Điều phối, họp nhóm, theo dõi tiến độ, tổng hợp bài nộp |
| Nguyễn Hoàng Kỳ Anh | Chức năng 1: giao diện khách, gọi món, ghi chú; giao diện gợi ý và hỏi đáp món của chức năng 5; chuyển ngôn ngữ giao diện | Viết tài liệu và kiểm thử phần mình làm |
| Nguyễn Dương Hoàng Phi | Chức năng 2: bếp, thời gian thực, hiển thị ghi chú; phần server gọi AI của chức năng 5 | Viết tài liệu và kiểm thử phần mình làm |
| Nguyễn Minh Hoàng | Chức năng 4: quản lý, phân quyền; thiết kế CSDL, dữ liệu món theo nhiều ngôn ngữ | Viết tài liệu và kiểm thử phần mình làm |

Ở giai đoạn phân tích và thiết kế, cả nhóm cùng làm, mỗi người viết phần của chức năng mình phụ trách. Khi kiểm thử, mọi người kiểm thử chéo phần của nhau.

### 5.2. Chi phí dự kiến

| Khoản | Đơn giá ước tính | Thành tiền |
|---|---|---|
| Thuê máy chủ Windows (VPS) | 400.000 đ/tháng × 3 tháng | 1.200.000 đ |
| Dịch vụ AI (API) | 150.000 đ/tháng × 3 tháng | 450.000 đ |
| Tên miền | 250.000 đ/năm | 250.000 đ |
| In mã QR dán bàn | 5.000 đ × 10 bàn | 50.000 đ |
| Công sức nhóm | 4 người × 8 giờ × 13 tuần | Không tính tiền |
| **Tổng** | | **1.950.000 đ** |

Các khoản tiền chỉ là ước tính, nhóm sẽ cập nhật theo giá thực tế khi triển khai.
