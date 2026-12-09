| **Nhập môn công nghệ phần mềm** | **Tài liệu thiết kế** |
| --- | --- |

# NHẬP MÔN CÔNG NGHỆ PHẦN MỀM

## TÀI LIỆU THIẾT KẾ

*Yêu cầu nhóm sinh viên hoàn thành tài liệu **thiết kế** cho đồ án đã được giao theo biểu mẫu đính kèm.*

Bộ môn Công nghệ phần mềm  
Khoa Công nghệ thông tin  
Đại học Khoa học tự nhiên TP HCM

---

## MỤC LỤC

1. Bảng đánh giá thành viên  
2. Mô hình quan niệm  
3. Thiết kế kiến trúc  
4. Thiết kế dữ liệu  
   - 4.1 Sơ đồ dữ liệu  
   - 4.2 Đặc tả dữ liệu  
5. Thiết kế giao diện người dùng  
   - 5.1 Sơ đồ liên kết màn hình  
   - 5.2 Mô tả chi tiết từng màn hình  
6. Thiết kế API  
   - 6.1 Quy ước chung  
   - 6.2 API phía khách  
   - 6.3 API phía nhân viên  
   - 6.4 Sự kiện thời gian thực (WebSocket)  

---

# 1. Bảng đánh giá thành viên

| **MSSV** | **Họ Tên** | **% đóng góp (tối đa 100%)** | **Chữ ký** |
| --- | --- | --- | --- |
| 24120349 | Bùi Tấn Kiên | 100% | Kiên |
| 24120258 | Nguyễn Hoàng Kỳ Anh | 100% | Anh |
| 24120407 | Nguyễn Dương Hoàng Phi | 100% | Phi |
| 24120314 | Nguyễn Minh Hoàng | 100% | Hoàng |

---

# 2. Mô hình quan niệm

Mô hình quan niệm (EER) dưới đây được vẽ bằng Mermaid `erDiagram`, mô tả các thực thể ngữ nghĩa của hệ thống quản lý bàn và gọi món bằng QR, kèm quan hệ và tính chất (khóa chính `PK`, khóa ngoại `FK`).

## 2.1 Sơ đồ EER

```mermaid
erDiagram
    BAN ||--o{ PHIEN : "có nhiều"
    PHIEN ||--o{ DON : "chứa nhiều đơn"
    PHIEN ||--o{ HOA_DON : "có nhiều (mở lại tạo đơn mới)"
    PHIEN ||--o{ PHIEN_TOKEN : "cấp token"
    DON ||--o{ MON_TRONG_DON : "gồm nhiều món"
    MON ||--o{ MON_TRONG_DON : "được gọi"
    MON }o--o{ THE_VI : "có nhiều thẻ vị"
    DANH_MUC ||--o{ MON : "chứa nhiều"
    TAI_KHOAN_NHAN_VIEN |o--o{ MON_TRONG_DON : "huỷ"
    TAI_KHOAN_NHAN_VIEN |o--o{ HOA_DON : "xác nhận"
    TAI_KHOAN_NHAN_VIEN ||--o{ PHIEN_DANG_NHAP : "có phiên đăng nhập"
    TAI_KHOAN_NHAN_TIEN |o--o{ HOA_DON : "được lưu snapshot"
    THIET_BI ||--o{ PHIEN_TOKEN : "nhận token"
    THIET_BI ||--o{ LUOT_HOI_AI : "đếm lượt hỏi"
    THIET_BI ||--o{ DON : "gửi đơn"

    BAN {
        int ma_ban PK
        string ten_ban
        string khu_vuc
        string trang_thai "Trống|Đang phục vụ|Chờ thanh toán|Ngừng sử dụng"
        string ma_qr
        boolean da_co_hoa_don
    }
    PHIEN {
        int ma_phien PK
        int ma_ban FK
        string ma_truy_cap "6 chữ số, NULL khi đóng phiên"
        string trang_thai "Đang phục vụ|Đã chốt|Đã đóng"
        timestamp thoi_gian_mo
        timestamp thoi_gian_dong
    }
    DON {
        int ma_don PK
        int ma_phien FK
        string ma_yeu_cau "mã chống gửi trùng"
        string device_token FK "thiết bị gửi đơn"
        timestamp thoi_gian_gui
    }
    MON_TRONG_DON {
        int ma_mtd PK
        int ma_don FK
        int ma_mon FK
        int so_luong
        numeric don_gia_luc_dat
        string ghi_chu
        string trang_thai "Chờ|Đang làm|Xong|Huỷ"
        int nguoi_huy FK
        string ly_do_huy
        timestamp thoi_gian_huy
        timestamp thoi_gian_doi_trang_thai
    }
    MON {
        int ma_mon PK
        string ten_viet
        string ten_anh
        string mo_ta_viet
        string mo_ta_anh
        string nguyen_lieu_viet
        string nguyen_lieu_anh
        string hinh_anh
        numeric gia
        int ma_danh_muc FK
        int muc_cay
        string che_do_an
        string tinh_trang "Còn|Hết"
        string hien_thi "Hiện|Ẩn"
    }
    THE_VI {
        int ma_the_vi PK
        string ma_code "Cay|Ngọt|Chua|Mặn"
        string nhan_viet
        string nhan_anh
    }
    DANH_MUC {
        int ma_danh_muc PK
        string ten_viet
        string ten_anh
    }
    HOA_DON {
        int ma_hoa_don PK
        int ma_phien FK
        int ma_tai_khoan_nhan_tien FK
        numeric tong_tien
        string hinh_thuc_khach_chon "hình thức khách chọn lúc đầu|null"
        string hinh_thuc_tt "hình thức cuối cùng khi xác nhận|null"
        string trang_thai "Chờ thanh toán|Đã thanh toán|Đã huỷ"
        timestamp thoi_gian
        int nguoi_xac_nhan FK
        boolean da_bao_da_chuyen_khoan
        timestamp thoi_gian_bao_chuyen_khoan
        timestamp thoi_gian_xac_nhan
        string snapshot_ngan_hang
        string snapshot_so_tai_khoan
        string snapshot_ten_chu
    }
    TAI_KHOAN_NHAN_VIEN {
        int ma_tai_khoan PK
        string ten_dang_nhap
        string mat_khau_bam
        string ho_ten
        string vai_tro "bếp|thu ngân|quản lý"
        string trang_thai "Mở|Khoá"
        int so_lan_sai_mat_khau
        boolean can_doi_mat_khau
        timestamp khoa_den "tạm khoá do sai mật khẩu"
    }
    PHIEN_DANG_NHAP {
        string ma_session PK
        int ma_tai_khoan FK
        timestamp thoi_gian_dang_nhap
        timestamp thoi_gian_cuoi_thao_tac
        timestamp thoi_gian_het_han
    }
    TAI_KHOAN_NHAN_TIEN {
        int ma_tai_khoan PK
        string ngan_hang
        string so_tai_khoan
        string ten_chu_tai_khoan
    }
    PHIEN_TOKEN {
        int ma_token PK
        string device_token FK
        int ma_phien FK
        timestamp thoi_gian_cap
        boolean con_hieu_luc
    }
    THIET_BI {
        string device_token PK
        string ngon_ngu "vi|en"
        int so_lan_sai_ma
        timestamp khoa_den
        timestamp tao_luc
    }
    LUOT_HOI_AI {
        int ma_luot PK
        string device_token FK
        timestamp thoi_gian "mỗi lượt hỏi một dòng"
    }
```

## 2.2 Giải thích mối quan hệ chính

| STT | Quan hệ | Ý nghĩa |
| --- | --- | --- |
| 1 | BAN 1 : N PHIEN | Mỗi bàn có nhiều phiên phục vụ theo thời gian, nhưng chỉ tối đa 1 phiên đang mở (A3). |
| 2 | PHIEN 1 : N DON | Khách gửi nhiều đơn trong cùng phiên; mỗi đơn có mã yêu cầu chống gửi trùng (B5, B6). |
| 3 | DON 1 : N MON_TRONG_DON | Mỗi đơn gồm nhiều món, mỗi món lưu giá tại thời điểm đặt (B4, D9). |
| 4 | MON 1 : N MON_TRONG_DON | Mỗi dòng món trong đơn trỏ tới một món của thực đơn; món đã từng nằm trong đơn chỉ ẩn, không xoá (E2). |
| 5 | DANH_MUC 1 : N MON | Mỗi món thuộc một danh mục; danh mục còn món thì không xoá được (E8). |
| 6 | MON N : N THE_VI | Một món có nhiều thẻ vị (Cay + Mặn), lưu qua bảng trung gian `MON_THE_VI`. |
| 7 | PHIEN 1 : N HOA_DON | Mở lại phiên rồi chốt lại tạo hoá đơn mới; hoá đơn cũ chuyển "Đã huỷ" (D8). |
| 8 | TAI_KHOAN_NHAN_TIEN 0..1 : N HOA_DON | Thông tin tài khoản được sao chép (snapshot) vào hoá đơn lúc tạo; đổi tài khoản sau không ảnh hưởng hoá đơn cũ (D4). |
| 9 | TAI_KHOAN_NHAN_VIEN 0..1 : N HOA_DON | Thu ngân xác nhận đã nhận tiền được ghi lại trên hoá đơn (D6). |
| 10 | TAI_KHOAN_NHAN_VIEN 0..1 : N MON_TRONG_DON | Nhân viên huỷ món được ghi lại cùng lý do và thời điểm (C5). |
| 11 | TAI_KHOAN_NHAN_VIEN 1 : N PHIEN_DANG_NHAP | Mỗi lần đăng nhập tạo một phiên làm việc, hết hạn sau 8 giờ không thao tác (E6). |
| 12 | PHIEN 1 : N PHIEN_TOKEN | Mỗi phiên cấp token cho các thiết bị đã nhập đúng mã; thu hồi khi cấp mã mới hoặc đóng phiên (A4, A8). |
| 13 | THIET_BI 1 : N PHIEN_TOKEN | Một thiết bị có thể vào nhiều phiên theo thời gian, nhưng chỉ một token còn hiệu lực trên mỗi phiên (A7). |
| 14 | THIET_BI 1 : N LUOT_HOI_AI | Mỗi lượt hỏi AI là một dòng gắn với thiết bị, không gắn danh tính; đếm trong 24 giờ gần nhất (F9). |
| 15 | THIET_BI 1 : N DON | Mỗi đơn ghi thiết bị đã gửi, để áp giới hạn 5 đơn mỗi phút mỗi thiết bị (B4). |

---

# 3. Thiết kế kiến trúc

Hệ thống xây dựng theo mô hình **MVC (Model–View–Controller)**, triển khai trên kiến trúc **Client–Server** (web app). Bên cạnh các tầng nội bộ, hệ thống còn tương tác với **hai hệ thống ngoài** là dịch vụ AI và ngân hàng/VietQR.

## 3.1 Cây phân rã hệ thống (chiều dọc)

```
Hệ thống quản lý bàn và gọi món QR
├── Tầng trình bày (View – React, mobile-first)
│   ├── Giao diện khách (M01–M07): thực đơn, nhập mã, giỏ hàng,
│   │   gợi ý AI, hỏi AI, đơn của bàn, thanh toán
│   ├── Giao diện bếp (M08): màn hình bếp realtime
│   ├── Giao diện thu ngân (M09, M10): danh sách bàn, đơn và hoá đơn của bàn
│   ├── Giao diện quản lý (M11, M12, M14): món và danh mục, bàn/QR/tài khoản nhận tiền, tài khoản nhân viên
│   └── Đăng nhập chung cho nhân viên (M13)
│
├── Tầng điều khiển (Controller – Node.js/Express)
│   ├── Module phiên & bàn: mở bàn, cấp mã, cấp lại token, đóng bàn
│   ├── Module gọi món: giỏ hàng, gửi đơn (idempotent), cập nhật trạng thái
│   ├── Module bếp & huỷ: đổi trạng thái, hoàn tác 10 phút, huỷ kèm lý do
│   ├── Module thanh toán: chốt đơn, tạo QR VietQR, xác nhận, mở lại
│   ├── Module quản lý: thực đơn, danh mục, bàn, tài khoản nhân viên
│   ├── Module xác thực & phân quyền: phiên đăng nhập lưu ở bảng PHIEN_DANG_NHAP,
│   │   backend kiểm tra vai trò và trạng thái tài khoản ở mọi yêu cầu
│   └── Module AI: gợi ý, hỏi đáp, giới hạn lượt, phương án dự phòng
│
├── Tầng dữ liệu (Model – PostgreSQL)
│   ├── Truy vấn/transaction qua ORM/DAO
│   ├── Repository cho từng thực thể (Bàn, Phiên, Đơn, Món, Hoá đơn…)
│   ├── Bảng lưu snapshot giá, tài khoản, lịch sử huỷ
│   └── Ảnh món lưu thành tệp trên server (Windows Server), CSDL chỉ lưu đường dẫn ở cột hinh_anh
│
├── Hạ tầng trung gian
│   ├── WebSocket (Socket.IO): đẩy đơn mới/trạng thái món realtime
│   ├── Bộ đếm tạm lượt hỏi AI theo địa chỉ IP (trong bộ nhớ server, không lưu CSDL)
│   ├── Logger ghi log lỗi (không ghi nội dung câu hỏi AI, N10), sao lưu CSDL định kỳ (N5)
│   └── Máy chủ Windows Server: server Node.js chạy nền như một dịch vụ (N9)
│
└── Hệ thống ngoài
    ├── Dịch vụ AI (LLM qua API): gợi ý & hỏi đáp, API key chỉ ở server
    └── Ngân hàng / VietQR: tạo mã QR chuyển khoản (không tích hợp cổng thanh toán)
```

## 3.2 Điểm đặc biệt trong kiến trúc

- **MVC + phân tầng rõ ràng**: giao diện (View), xử lý nghiệp vụ (Controller) và dữ liệu (Model) tách bạch, dễ bảo trì.
- **Client–Server / 3-tier**: React ở trình duyệt, Express ở server, PostgreSQL riêng biệt.
- **Real-time bằng WebSocket**: với tối đa 10 bàn dùng cùng lúc, đơn mới và đổi trạng thái món được đẩy tới bếp và khách trong 3 giây (N1).
- **Hệ thống ngoài**: dịch vụ AI gọi qua API (có phương án dự phòng khi lỗi/ quá 10 giây – F8); QR thanh toán theo chuẩn VietQR do ngân hàng cung cấp, thu ngân đối chiếu thủ công.
- **Phân quyền backend**: mọi API kiểm tra vai trò và trạng thái tài khoản, không chỉ ẩn nút giao diện (E7).
- **Tách phiên phục vụ và phiên đăng nhập**: phiên bàn sống đến khi đóng; phiên nhân viên hết hạn sau 8 giờ không thao tác (E6).
- **Idempotency**: mỗi lần gửi đơn có mã yêu cầu riêng, tránh tạo trùng khi bấm nhiều lần/mạng chậm (B5).
- **Bảo mật (N3)**: dùng HTTPS khi triển khai công khai; mật khẩu nhân viên lưu dạng băm; kiểm tra và làm sạch dữ liệu đầu vào (chống SQL injection, XSS), thao tác của nhân viên có chống CSRF; API key của dịch vụ AI chỉ lưu ở biến môi trường trên server, không đưa vào frontend hay Git.
- **Triển khai và giao diện (N6, N9)**: server chạy nền như một dịch vụ trên Windows Server và ghi log lỗi; giao diện khách thiết kế mobile-first, dùng tốt từ chiều rộng màn hình 360 px.
- **Tương thích (N7)**: khách dùng Chrome hoặc Safari phiên bản gần đây; nhân viên dùng Chrome hoặc Edge.

---

# 4. Thiết kế dữ liệu

## 4.1 Sơ đồ dữ liệu

Sơ đồ dữ liệu (mức vật lý) vẽ bằng Mermaid `erDiagram`, gồm đầy đủ 15 bảng với kiểu dữ liệu, khóa chính (`PK`), khóa ngoại (`FK`), ràng buộc duy nhất (`UK`) và quan hệ. Tên bảng, tên cột khớp với bảng đặc tả ở mục 4.2.

```mermaid
erDiagram
    BAN ||--o{ PHIEN : "1:N"
    PHIEN ||--o{ DON : "1:N"
    DON ||--o{ MON_TRONG_DON : "1:N"
    MON ||--o{ MON_TRONG_DON : "1:N"
    DANH_MUC ||--o{ MON : "1:N"
    MON ||--o{ MON_THE_VI : "1:N"
    THE_VI ||--o{ MON_THE_VI : "1:N"
    PHIEN ||--o{ HOA_DON : "1:N"
    TAI_KHOAN_NHAN_TIEN |o--o{ HOA_DON : "0..1:N snapshot"
    TAI_KHOAN_NHAN_VIEN |o--o{ HOA_DON : "0..1:N xác nhận"
    TAI_KHOAN_NHAN_VIEN |o--o{ MON_TRONG_DON : "0..1:N huỷ"
    TAI_KHOAN_NHAN_VIEN ||--o{ PHIEN_DANG_NHAP : "1:N"
    PHIEN ||--o{ PHIEN_TOKEN : "1:N"
    THIET_BI ||--o{ PHIEN_TOKEN : "1:N"
    THIET_BI ||--o{ LUOT_HOI_AI : "1:N"
    THIET_BI ||--o{ DON : "1:N"

    BAN {
        INTEGER ma_ban PK
        VARCHAR ten_ban UK
        VARCHAR khu_vuc
        trang_thai_ban trang_thai
        VARCHAR ma_qr
        BOOLEAN da_co_hoa_don
    }
    PHIEN {
        INTEGER ma_phien PK
        INTEGER ma_ban FK
        CHAR ma_truy_cap UK "NULL khi đóng"
        trang_thai_phien trang_thai
        TIMESTAMP thoi_gian_mo
        TIMESTAMP thoi_gian_dong
    }
    DON {
        INTEGER ma_don PK
        INTEGER ma_phien FK
        VARCHAR ma_yeu_cau "UK cùng ma_phien"
        VARCHAR device_token FK
        TIMESTAMP thoi_gian_gui
    }
    MON_TRONG_DON {
        INTEGER ma_mtd PK
        INTEGER ma_don FK
        INTEGER ma_mon FK
        INTEGER so_luong
        NUMERIC don_gia_luc_dat
        VARCHAR ghi_chu
        trang_thai_mon_trong_don trang_thai
        INTEGER nguoi_huy FK
        VARCHAR ly_do_huy
        TIMESTAMP thoi_gian_huy
        TIMESTAMP thoi_gian_doi_trang_thai
    }
    MON {
        INTEGER ma_mon PK
        VARCHAR ten_viet
        VARCHAR ten_anh
        TEXT mo_ta_viet
        TEXT mo_ta_anh
        VARCHAR nguyen_lieu_viet
        VARCHAR nguyen_lieu_anh
        VARCHAR hinh_anh
        NUMERIC gia
        INTEGER ma_danh_muc FK
        SMALLINT muc_cay
        VARCHAR che_do_an
        tinh_trang_mon tinh_trang
        hien_thi_mon hien_thi
    }
    THE_VI {
        INTEGER ma_the_vi PK
        VARCHAR ma_code UK
        VARCHAR nhan_viet
        VARCHAR nhan_anh
    }
    MON_THE_VI {
        INTEGER ma_mon PK,FK
        INTEGER ma_the_vi PK,FK
    }
    DANH_MUC {
        INTEGER ma_danh_muc PK
        VARCHAR ten_viet
        VARCHAR ten_anh
    }
    HOA_DON {
        INTEGER ma_hoa_don PK
        INTEGER ma_phien FK
        INTEGER ma_tai_khoan_nhan_tien FK
        NUMERIC tong_tien
        hinh_thuc_tt hinh_thuc_khach_chon "NULL lúc chốt"
        hinh_thuc_tt hinh_thuc_tt "NULL lúc chốt"
        trang_thai_hoa_don trang_thai
        TIMESTAMP thoi_gian
        INTEGER nguoi_xac_nhan FK
        TIMESTAMP thoi_gian_xac_nhan
        BOOLEAN da_bao_da_chuyen_khoan
        TIMESTAMP thoi_gian_bao_chuyen_khoan
        VARCHAR snapshot_ngan_hang
        VARCHAR snapshot_so_tai_khoan
        VARCHAR snapshot_ten_chu
    }
    TAI_KHOAN_NHAN_VIEN {
        INTEGER ma_tai_khoan PK
        VARCHAR ten_dang_nhap UK
        VARCHAR mat_khau_bam
        VARCHAR ho_ten
        vai_tro_nv vai_tro
        trang_thai_tk trang_thai
        INTEGER so_lan_sai_mat_khau
        BOOLEAN can_doi_mat_khau
        TIMESTAMP khoa_den
    }
    PHIEN_DANG_NHAP {
        VARCHAR ma_session PK
        INTEGER ma_tai_khoan FK
        TIMESTAMP thoi_gian_dang_nhap
        TIMESTAMP thoi_gian_cuoi_thao_tac
        TIMESTAMP thoi_gian_het_han
    }
    TAI_KHOAN_NHAN_TIEN {
        INTEGER ma_tai_khoan PK
        VARCHAR ngan_hang
        VARCHAR so_tai_khoan
        VARCHAR ten_chu_tai_khoan
    }
    THIET_BI {
        VARCHAR device_token PK
        VARCHAR ngon_ngu
        INTEGER so_lan_sai_ma
        TIMESTAMP khoa_den
        TIMESTAMP tao_luc
    }
    PHIEN_TOKEN {
        INTEGER ma_token PK
        VARCHAR device_token FK
        INTEGER ma_phien FK
        TIMESTAMP thoi_gian_cap
        BOOLEAN con_hieu_luc
    }
    LUOT_HOI_AI {
        INTEGER ma_luot PK
        VARCHAR device_token FK
        TIMESTAMP thoi_gian
    }
```

## 4.2 Đặc tả dữ liệu

Đặc tả theo chuẩn **PostgreSQL**: khóa tự tăng dùng `GENERATED BY DEFAULT AS IDENTITY` (hoặc `SERIAL`), kiểu liệt kê dùng `CREATE TYPE … AS ENUM` (xem 4.2.15) hoặc ràng buộc `CHECK`, thời gian dùng `TIMESTAMP`.

### 4.2.1 Bảng BAN

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_ban | INTEGER | NOT NULL, IDENTITY | PK | Mã bàn |
| ten_ban | VARCHAR(50) | NOT NULL, UNIQUE | | Tên bàn, ví dụ Bàn 03 |
| khu_vuc | VARCHAR(50) | NOT NULL | | Khu vực, ví dụ Khu B |
| trang_thai | trang_thai_ban | NOT NULL, DEFAULT 'Trống' | | enum: Trống, Đang phục vụ, Chờ thanh toán, Ngừng sử dụng |
| ma_qr | VARCHAR(255) | NULLABLE | | Đường dẫn chứa mã bàn để in QR |
| da_co_hoa_don | BOOLEAN | NOT NULL, DEFAULT FALSE | | Đặt TRUE khi bàn từng có hoá đơn; phục vụ luật E3 |

### 4.2.2 Bảng PHIEN

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_phien | INTEGER | NOT NULL, IDENTITY | PK | Mã phiên phục vụ |
| ma_ban | INTEGER | NOT NULL | FK → BAN | Bàn được mở |
| ma_truy_cap | CHAR(6) | NULLABLE, UNIQUE | | Mã ngẫu nhiên 6 chữ số cho khách (A3). Đặt NULL khi đóng phiên để thu hồi mã (A8) và tránh trùng với mã của phiên cũ |
| trang_thai | trang_thai_phien | NOT NULL, DEFAULT 'Đang phục vụ' | | enum: Đang phục vụ, Đã chốt, Đã đóng |
| thoi_gian_mo | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời gian mở phiên |
| thoi_gian_dong | TIMESTAMP | NULLABLE | | Thời gian đóng phiên |

Ràng buộc bổ sung: mỗi `ma_ban` chỉ có tối đa một phiên chưa đóng, tức `trang_thai <> 'Đã đóng'` (partial unique index trên `ma_ban`), phục vụ yêu cầu A3.

### 4.2.3 Bảng DON

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_don | INTEGER | NOT NULL, IDENTITY | PK | Mã đơn gửi của khách |
| ma_phien | INTEGER | NOT NULL | FK → PHIEN | Phiên chứa đơn |
| ma_yeu_cau | VARCHAR(100) | NOT NULL, UNIQUE(ma_phien, ma_yeu_cau) | | Mã yêu cầu do client sinh, chống gửi trùng (B5) |
| device_token | VARCHAR(100) | NOT NULL | FK → THIET_BI | Thiết bị gửi đơn, dùng để đếm giới hạn 5 đơn mỗi phút mỗi thiết bị (B4); tạo chỉ mục `(device_token, thoi_gian_gui)` |
| thoi_gian_gui | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời điểm gửi đơn |

### 4.2.4 Bảng MON_TRONG_DON

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_mtd | INTEGER | NOT NULL, IDENTITY | PK | Mã món trong đơn |
| ma_don | INTEGER | NOT NULL | FK → DON | Đơn chứa món |
| ma_mon | INTEGER | NOT NULL | FK → MON | Món được gọi |
| so_luong | INTEGER | NOT NULL, CHECK (so_luong > 0) | | Số lượng |
| don_gia_luc_dat | NUMERIC(15,0) | NOT NULL, CHECK (don_gia_luc_dat >= 0) | | Giá lưu tại thời điểm gửi (B4, D9) |
| ghi_chu | VARCHAR(200) | NULLABLE | | Ghi chú tối đa 200 ký tự, không đổi giá |
| trang_thai | trang_thai_mon_trong_don | NOT NULL, DEFAULT 'Chờ' | | enum: Chờ, Đang làm, Xong, Huỷ |
| nguoi_huy | INTEGER | NULLABLE | FK → TAI_KHOAN_NHAN_VIEN | Người huỷ (bếp hoặc thu ngân, C5) |
| ly_do_huy | VARCHAR(255) | NULLABLE | | Lý do huỷ (C5) |
| thoi_gian_huy | TIMESTAMP | NULLABLE | | Thời điểm huỷ (C5) |
| thoi_gian_doi_trang_thai | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Mốc để hoàn tác Xong→Đang làm trong 10 phút (C3) |

### 4.2.5 Bảng MON

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_mon | INTEGER | NOT NULL, IDENTITY | PK | Mã món |
| ten_viet | VARCHAR(150) | NOT NULL | | Tên tiếng Việt |
| ten_anh | VARCHAR(150) | NULLABLE | | Tên tiếng Anh, thiếu thì hiện tiếng Việt |
| mo_ta_viet | TEXT | NULLABLE | | Mô tả tiếng Việt |
| mo_ta_anh | TEXT | NULLABLE | | Mô tả tiếng Anh |
| nguyen_lieu_viet | VARCHAR(255) | NULLABLE | | Nguyên liệu chính tiếng Việt (E1) |
| nguyen_lieu_anh | VARCHAR(255) | NULLABLE | | Nguyên liệu chính tiếng Anh (E1) |
| hinh_anh | VARCHAR(255) | NULLABLE | | Đường dẫn tới tệp ảnh món trên server (B1, M11) |
| gia | NUMERIC(15,0) | NOT NULL, CHECK (gia > 0) | | Giá món VNĐ |
| ma_danh_muc | INTEGER | NOT NULL | FK → DANH_MUC | Danh mục chứa món |
| muc_cay | SMALLINT | NOT NULL, DEFAULT 0, CHECK (muc_cay BETWEEN 0 AND 3) | | Mức cay 0–3 |
| che_do_an | VARCHAR(50) | NULLABLE | | Chế độ ăn phù hợp, ví dụ Ăn chay |
| tinh_trang | tinh_trang_mon | NOT NULL, DEFAULT 'Còn' | | enum độc lập: Còn, Hết (tách khỏi hiển thị) |
| hien_thi | hien_thi_mon | NOT NULL, DEFAULT 'Hiện' | | enum độc lập: Hiện, Ẩn |

### 4.2.6 Bảng THE_VI và MON_THE_VI

| Bảng | Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- | --- |
| THE_VI | ma_the_vi | INTEGER | NOT NULL, IDENTITY | PK | Mã thẻ vị cố định |
| THE_VI | ma_code | VARCHAR(20) | NOT NULL, UNIQUE | | Mã dùng trong code: Cay, Ngọt, Chua, Mặn |
| THE_VI | nhan_viet | VARCHAR(50) | NOT NULL | | Nhãn tiếng Việt lấy từ chuỗi giao diện |
| THE_VI | nhan_anh | VARCHAR(50) | NOT NULL | | Nhãn tiếng Anh |
| MON_THE_VI | ma_mon | INTEGER | NOT NULL | FK → MON | Món có thẻ vị |
| MON_THE_VI | ma_the_vi | INTEGER | NOT NULL | FK → THE_VI | Thẻ vị được chọn (nhiều thẻ cho một món) |

Khóa chính của `MON_THE_VI` là `(ma_mon, ma_the_vi)`.

### 4.2.7 Bảng DANH_MUC

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_danh_muc | INTEGER | NOT NULL, IDENTITY | PK | Mã danh mục |
| ten_viet | VARCHAR(100) | NOT NULL | | Tên tiếng Việt |
| ten_anh | VARCHAR(100) | NULLABLE | | Tên tiếng Anh, thiếu thì hiện tiếng Việt (N8) |

### 4.2.8 Bảng HOA_DON

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_hoa_don | INTEGER | NOT NULL, IDENTITY | PK | Mã hoá đơn |
| ma_phien | INTEGER | NOT NULL | FK → PHIEN | Phiên thanh toán (1:N, không UNIQUE) |
| ma_tai_khoan_nhan_tien | INTEGER | NULLABLE | FK → TAI_KHOAN_NHAN_TIEN | Tài khoản gốc (để truy vết) |
| tong_tien | NUMERIC(15,0) | NOT NULL, CHECK (tong_tien >= 0) | | Tổng theo giá lúc đặt |
| hinh_thuc_khach_chon | hinh_thuc_tt | NULLABLE | | enum: Tiền mặt, Chuyển khoản; hình thức khách chọn ở M07, NULL lúc chốt (D4). Khác `hinh_thuc_tt` nghĩa là thu ngân đã đổi hình thức (U011 4b) |
| hinh_thuc_tt | hinh_thuc_tt | NULLABLE | | enum: Tiền mặt, Chuyển khoản; hình thức cuối cùng, mặc định bằng hình thức khách chọn, thu ngân có thể đổi trước khi xác nhận (D6, U011 4b) |
| trang_thai | trang_thai_hoa_don | NOT NULL, DEFAULT 'Chờ thanh toán' | | enum: Chờ thanh toán, Đã thanh toán, Đã huỷ (D8) |
| thoi_gian | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời điểm tạo hoá đơn |
| nguoi_xac_nhan | INTEGER | NULLABLE | FK → TAI_KHOAN_NHAN_VIEN | Thu ngân xác nhận (D6), không phải VARCHAR |
| da_bao_da_chuyen_khoan | BOOLEAN | NOT NULL, DEFAULT FALSE | | Cờ "Tôi đã chuyển khoản" (D5) |
| thoi_gian_bao_chuyen_khoan | TIMESTAMP | NULLABLE | | Thời điểm khách báo đã chuyển khoản (hiển thị ở M10) |
| thoi_gian_xac_nhan | TIMESTAMP | NULLABLE | | Thời điểm thu ngân xác nhận đã nhận tiền (D6) |
| snapshot_ngan_hang | VARCHAR(100) | NULLABLE | | Sao chép ngân hàng lúc tạo (D4) |
| snapshot_so_tai_khoan | VARCHAR(50) | NULLABLE | | Sao chép số tài khoản lúc tạo (D4) |
| snapshot_ten_chu | VARCHAR(100) | NULLABLE | | Sao chép tên chủ tài khoản lúc tạo (D4) |

Ràng buộc bổ sung: mỗi `ma_phien` chỉ có tối đa một hoá đơn ở trạng thái 'Chờ thanh toán' (partial unique index), vì khi mở lại phiên hoá đơn cũ phải chuyển 'Đã huỷ' trước khi tạo hoá đơn mới (D8).

### 4.2.9 Bảng TAI_KHOAN_NHAN_VIEN

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_tai_khoan | INTEGER | NOT NULL, IDENTITY | PK | Mã tài khoản |
| ten_dang_nhap | VARCHAR(50) | NOT NULL, UNIQUE | | Tên đăng nhập |
| mat_khau_bam | VARCHAR(255) | NOT NULL | | Mật khẩu đã băm (N3) |
| ho_ten | VARCHAR(100) | NOT NULL | | Họ tên nhân viên (M14) |
| vai_tro | vai_tro_nv | NOT NULL | | enum: bếp, thu ngân, quản lý |
| trang_thai | trang_thai_tk | NOT NULL, DEFAULT 'Mở' | | enum: Mở, Khoá (khoá bởi quản lý, khác tạm khoá bằng `khoa_den`) |
| so_lan_sai_mat_khau | INTEGER | NOT NULL, DEFAULT 0 | | Đếm sai liên tiếp (E6) |
| can_doi_mat_khau | BOOLEAN | NOT NULL, DEFAULT FALSE | | Cờ bắt đổi mật khẩu (U014 4c) |
| khoa_den | TIMESTAMP | NULLABLE | | Thời điểm tự mở lại sau khi bị tạm khoá do sai mật khẩu; dùng để báo thời gian còn lại (E6, U014 3c) |

*Lưu ý*: `thoi_gian_het_han` không nằm ở bảng này mà nằm ở `PHIEN_DANG_NHAP` vì thuộc về phiên làm việc.

### 4.2.10 Bảng PHIEN_DANG_NHAP

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_session | VARCHAR(64) | NOT NULL | PK | Mã phiên đăng nhập: chuỗi ngẫu nhiên khó đoán, đặt trong cookie HttpOnly (N3) |
| ma_tai_khoan | INTEGER | NOT NULL | FK → TAI_KHOAN_NHAN_VIEN | Tài khoản đăng nhập |
| thoi_gian_dang_nhap | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Bắt đầu phiên |
| thoi_gian_cuoi_thao_tac | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Cập nhật mỗi thao tác |
| thoi_gian_het_han | TIMESTAMP | NOT NULL | | Hết hạn sau 8 giờ không thao tác (E6) |

### 4.2.11 Bảng TAI_KHOAN_NHAN_TIEN

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_tai_khoan | INTEGER | NOT NULL, IDENTITY | PK | Mã tài khoản nhận tiền |
| ngan_hang | VARCHAR(100) | NOT NULL | | Tên ngân hàng |
| so_tai_khoan | VARCHAR(50) | NOT NULL | | Số tài khoản |
| ten_chu_tai_khoan | VARCHAR(100) | NOT NULL | | Tên chủ tài khoản |

### 4.2.12 Bảng THIET_BI

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| device_token | VARCHAR(100) | NOT NULL | PK | Token ngẫu nhiên server cấp cho trình duyệt |
| ngon_ngu | VARCHAR(2) | NOT NULL, DEFAULT 'vi', CHECK (ngon_ngu IN ('vi','en')) | | Ngôn ngữ khách chọn, ghi nhớ trên thiết bị (B8). Thiếu bản tiếng Anh thì dùng tiếng Việt (N8) |
| so_lan_sai_ma | INTEGER | NOT NULL, DEFAULT 0 | | Sai mã truy cập liên tiếp (A6) |
| khoa_den | TIMESTAMP | NULLABLE | | Khoá nhập mã 5 phút (A6) |
| tao_luc | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời điểm cấp token |

### 4.2.13 Bảng PHIEN_TOKEN

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_token | INTEGER | NOT NULL, IDENTITY | PK | Mã bản ghi token |
| device_token | VARCHAR(100) | NOT NULL | FK → THIET_BI | Thiết bị khách |
| ma_phien | INTEGER | NOT NULL | FK → PHIEN | Phiên thiết bị đã vào (A7) |
| thoi_gian_cap | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời điểm cấp |
| con_hieu_luc | BOOLEAN | NOT NULL, DEFAULT TRUE | | False khi thu hồi (A4, A8) |

Ràng buộc bổ sung: mỗi thiết bị chỉ có tối đa một token còn hiệu lực trên mỗi phiên (partial unique index `(device_token, ma_phien) WHERE con_hieu_luc`), phục vụ A7. Bản ghi `PHIEN_TOKEN` không bị xoá khi thu hồi; chỉ đặt `con_hieu_luc = FALSE`, để còn truy vết thiết bị đã từng vào phiên và phục vụ API đọc hoá đơn sau khi phiên đóng (D7).

### 4.2.14 Bảng LUOT_HOI_AI

| Thuộc tính | Kiểu dữ liệu | Ràng buộc | Khóa | Diễn giải |
| --- | --- | --- | --- | --- |
| ma_luot | INTEGER | NOT NULL, IDENTITY | PK | Mã lượt hỏi |
| device_token | VARCHAR(100) | NOT NULL | FK → THIET_BI | Thiết bị được đếm lượt (F9) |
| thoi_gian | TIMESTAMP | NOT NULL, DEFAULT NOW() | | Thời điểm hỏi AI |

Số lượt đã dùng trong 24 giờ gần nhất là số dòng của thiết bị có `thoi_gian > NOW() - INTERVAL '24 hours'`; vượt mặc định 20 lượt thì từ chối (F9). Tạo chỉ mục `(device_token, thoi_gian)` và xoá định kỳ các dòng cũ hơn 24 giờ.

Lượt hỏi theo địa chỉ IP (F9) chỉ được đếm tạm thời trong bộ nhớ của server để hạn chế việc xoá cookie, không lưu vào CSDL và không gắn với token thiết bị (N10).

### 4.2.15 Các kiểu liệt kê dùng chung (PostgreSQL)

```sql
CREATE TYPE trang_thai_ban AS ENUM ('Trống','Đang phục vụ','Chờ thanh toán','Ngừng sử dụng');
CREATE TYPE trang_thai_phien AS ENUM ('Đang phục vụ','Đã chốt','Đã đóng');
CREATE TYPE trang_thai_mon_trong_don AS ENUM ('Chờ','Đang làm','Xong','Huỷ');
CREATE TYPE tinh_trang_mon AS ENUM ('Còn','Hết');
CREATE TYPE hien_thi_mon AS ENUM ('Hiện','Ẩn');
CREATE TYPE hinh_thuc_tt AS ENUM ('Tiền mặt','Chuyển khoản');
CREATE TYPE trang_thai_hoa_don AS ENUM ('Chờ thanh toán','Đã thanh toán','Đã huỷ');
CREATE TYPE vai_tro_nv AS ENUM ('bếp','thu ngân','quản lý');
CREATE TYPE trang_thai_tk AS ENUM ('Mở','Khoá');
```

---

# 5. Thiết kế giao diện người dùng

Tên và nội dung màn hình được giữ nguyên theo wireframe M01–M14 của Analysis Report (PA2). Ở phần này trình bày thêm sơ đồ liên kết và mô tả thành phần/sự kiện/dữ liệu của từng màn hình.

## 5.1 Sơ đồ liên kết màn hình

```mermaid
flowchart TD
    subgraph KHACH["Phía khách"]
        M01["M01 Khách - Thực đơn"]
        M02["M02 Khách - Nhập mã vào bàn"]
        M03["M03 Khách - Giỏ hàng và ghi chú"]
        M04["M04 Khách - Gợi ý món bằng AI"]
        M05["M05 Khách - Hỏi đáp về món"]
        M06["M06 Khách - Đơn của bàn và chốt đơn"]
        M07["M07 Khách - Thanh toán"]
        M07T["M07 Khách - Thanh toán (trạng thái hoàn tất)"]
    end
    subgraph NV["Phía nhân viên"]
        M13["M13 Nhân viên - Đăng nhập"]
        M08["M08 Nhân viên bếp - Màn hình bếp"]
        M09["M09 Thu ngân - Danh sách bàn"]
        M10A["M10 Thu ngân - Hoá đơn của bàn (chế độ xem đơn, huỷ món)"]
        M10B["M10 Thu ngân - Hoá đơn của bàn"]
        QL["Menu quản lý"]
        M11L["M11 Quản lý - Thêm hoặc sửa món (chế độ danh sách, danh mục)"]
        M11["M11 Quản lý - Thêm hoặc sửa món"]
        M12["M12 Quản lý - Bàn, QR và tài khoản nhận tiền"]
        M14["M14 Quản lý - Tài khoản nhân viên"]
    end
    QRF[("Tệp ảnh QR tải về")]

    M01 -->|"Gợi ý cho tôi"| M04
    M01 -->|"Hỏi AI"| M05
    M01 -->|"Gọi món, chưa vào bàn"| M02
    M01 -->|"Giỏ hàng"| M03
    M01 -->|"Đơn của bàn"| M06
    M02 -->|"Đúng mã"| M03
    M03 -->|"Gửi đơn"| M06
    M03 -->|"Gửi đơn, chưa vào bàn"| M02
    M04 -->|"Thêm vào giỏ"| M03
    M04 -->|"Hỏi AI"| M05
    M05 -->|"Quay lại"| M01
    M06 -->|"Gọi thêm món"| M01
    M06 -->|"Chốt đơn"| M07
    M07 -->|"Thu ngân xác nhận"| M07T

    M13 -->|"Vai trò bếp"| M08
    M13 -->|"Vai trò thu ngân"| M09
    M13 -->|"Vai trò quản lý"| QL
    M09 -->|"Xem đơn (bàn đang phục vụ)"| M10A
    M09 -->|"Xem hoá đơn (bàn chờ thanh toán)"| M10B
    M10A -->|"Quay lại"| M09
    M10B -->|"Xác nhận / Mở lại phiên"| M09
    QL --> M11L
    QL --> M12
    QL --> M14
    M11L -->|"Thêm / Sửa"| M11
    M11 -->|"Lưu / Huỷ"| M11L
    M12 -.->|"Tải QR"| QRF
```

Ghi chú: mọi màn hình nhân viên (M08 đến M12, M14) có nút **Đăng xuất** để quay về M13. M10 có hai chế độ: *Đơn của bàn* khi bàn đang phục vụ (thu ngân xem đơn và huỷ món Chờ, U009) và *Hoá đơn của bàn* khi bàn chờ thanh toán (U011). M11 có chế độ danh sách (tìm kiếm, lọc theo danh mục, quản lý danh mục E8) và chế độ form thêm hoặc sửa món.

## 5.2 Mô tả chi tiết từng màn hình

| Màn hình | Tên (theo PA2) | Use case | Thành phần chính | Sự kiện | Dữ liệu hiển thị |
| --- | --- | --- | --- | --- | --- |
| M01 | Khách - Thực đơn | U001, U006, U007 | Nút VI/EN, nút Gợi ý AI, danh mục, danh sách món (ảnh, tên, giá, thẻ vị, mức cay), nút Thêm, nút Hỏi AI, thanh Giỏ hàng/Gọi món | Chọn danh mục, đổi ngôn ngữ (lưu lựa chọn trên thiết bị), thêm vào giỏ, mở gợi ý/hỏi AI, mở giỏ hàng | Món đang Hiện, mô tả theo ngôn ngữ, món Hết mờ và không chọn được |
| M02 | Khách - Nhập mã vào bàn | U003 | 6 ô nhập mã, thông báo số lần còn, nút Xác nhận | Nhập mã, xác nhận, bị khoá 5 phút sau 5 lần sai | Mã 6 chữ số, số lần thử còn lại |
| M03 | Khách - Giỏ hàng và ghi chú | U004 | Danh sách món trong giỏ, ô ghi chú (200 ký tự), nút +/-/Xoá, tạm tính, nút Gửi đơn | Sửa số lượng, sửa ghi chú, xoá món, gửi đơn; nếu giá đã đổi, cập nhật giá mới vào giỏ, báo khách, chưa tạo đơn và chờ khách gửi lại | Tên món, giá, ghi chú, đếm ký tự, tạm tính |
| M04 | Khách - Gợi ý món bằng AI | U006 | Checkbox khẩu vị (nhiều chọn), chế độ ăn, ngân sách, ghi chú tự do, nút Gợi ý, danh sách gợi ý | Chọn khẩu vị, gợi ý, thêm vào giỏ, hỏi AI về món | Món gợi ý kèm lý do, lưu ý không thay thế thông tin dị ứng |
| M05 | Khách - Hỏi đáp về món | U007 | Câu hỏi gợi ý nhanh, lịch sử hội thoại, ô nhập (300 ký tự), nút Gửi | Gửi câu hỏi, chọn câu gợi ý, quay lại thực đơn | Câu trả lời AI theo ngôn ngữ, lưu ý dị ứng |
| M06 | Khách - Đơn của bàn và chốt đơn | U005, U010 | Danh sách món kèm trạng thái, ghi chú, tạm tính, nút Gọi thêm, nút Chốt đơn | Xem trạng thái realtime, gọi thêm, chốt đơn (có xác nhận) | Tất cả đơn của bàn, món huỷ kèm lý do, tạm tính không gồm món huỷ |
| M07 | Khách - Thanh toán | U010 | Mã hoá đơn, tổng tiền, chọn hình thức, QR VietQR, nút "Tôi đã chuyển khoản" | Chọn tiền mặt/chuyển khoản, báo đã chuyển; khi thu ngân xác nhận thì chuyển sang lời cảm ơn | QR chứa tài khoản + số tiền + mã hoá đơn, trạng thái chờ thu ngân, lời cảm ơn khi hoàn tất |
| M08 | Nhân viên bếp - Màn hình bếp | U008, U009 | Tab Đang xử lý/Vừa xong, danh sách món theo thứ tự gửi, ghi chú in đậm, nút Bắt đầu/Xong/Huỷ, nút Hết/Còn món | Đổi trạng thái, hoàn tác 10 phút, huỷ món, báo hết món | Bàn, thời gian gửi, số lượng, ghi chú, nhãn MỚI |
| M09 | Thu ngân - Danh sách bàn | U002, U011 | Nút Làm mới, danh sách bàn kèm trạng thái, nút Mở bàn/Xem đơn/Cấp mã mới/Xem hoá đơn | Mở bàn, cấp mã mới, xem đơn, xem hoá đơn | Mã truy cập 6 số, trạng thái bàn, hình thức thanh toán, cờ đã báo chuyển khoản |
| M10 | Thu ngân - Hoá đơn của bàn | U011, U009 | Danh sách món kèm nút Huỷ, món đã huỷ, tổng cộng, hình thức, nút Xác nhận/Mở lại | Huỷ món, đổi hình thức, xác nhận đã nhận tiền, mở lại phiên (cảnh báo nếu khách đã báo chuyển khoản). Chế độ *Đơn của bàn* chỉ có xem đơn và huỷ món Chờ | Giá lúc đặt, snapshot tài khoản, cờ và thời điểm khách báo đã chuyển khoản |
| M11 | Quản lý - Thêm hoặc sửa món | U012 | Form tên VI/EN, mô tả, nguyên liệu VI/EN, ảnh, giá, danh mục, thẻ vị (nhiều), mức cay, chế độ ăn, Hiện/Ẩn, Còn/Hết | Lưu, huỷ form; chế độ danh sách có tìm kiếm, lọc danh mục, quản lý danh mục; xoá hẳn chỉ khi món chưa từng nằm trong đơn, ngược lại chỉ ẩn | Thông tin món đầy đủ theo E1, danh sách món và danh mục |
| M12 | Quản lý - Bàn, QR và tài khoản nhận tiền | U013 | Nút Thêm bàn, danh sách bàn kèm Tải QR/Tạo lại QR/Sửa/Xoá, form tài khoản ngân hàng | Thêm/sửa/xoá bàn, tải QR, tạo lại QR, lưu tài khoản | Bàn và trạng thái, QR, tài khoản nhận tiền |
| M13 | Nhân viên - Đăng nhập | U014 | Ô tên đăng nhập, mật khẩu, nút Đăng nhập | Đăng nhập, sai 5 lần bị khoá tạm, bắt đổi mật khẩu | Thông báo lỗi, trạng thái khoá |
| M14 | Quản lý - Tài khoản nhân viên | U015 | Nút Thêm tài khoản, danh sách (tên đăng nhập, họ tên, vai trò), nút Khoá/Mở khoá/Đặt lại mật khẩu | Tạo, khoá, mở khoá, đặt lại mật khẩu, gán vai trò | Họ tên, vai trò, trạng thái tài khoản |

# 6. Thiết kế API

## 6.1 Quy ước chung

- Giao thức REST trên HTTPS, dữ liệu JSON (UTF-8), tiền tố `/api`. Tên đường dẫn và trường dùng chữ không dấu, trùng với tên cột ở mục 4.2.
- **Khách** không có tài khoản: server cấp `device_token` ngẫu nhiên trong cookie HttpOnly ở lần truy cập đầu (bảng `THIET_BI`). Các API gọi món chỉ chấp nhận khi thiết bị có bản ghi `PHIEN_TOKEN` còn hiệu lực trên phiên đang mở (A5, A7). Xem thực đơn và hỏi AI không cần vào bàn. Các API ghi hoá đơn của khách chỉ nhận khi thiết bị có `PHIEN_TOKEN` còn hiệu lực của phiên chứa hoá đơn; riêng `GET /api/hoa-don/{id}` cho phép thiết bị đã từng có token của phiên đó, kể cả sau khi phiên đóng, và chỉ đọc. Không đủ nếu chỉ biết mã hoá đơn. Cookie `device_token` đặt `SameSite=Lax` và server kiểm tra header `Origin` ở các thao tác ghi của khách (gửi đơn, chốt đơn, báo đã chuyển khoản).
- **Nhân viên** đăng nhập bằng tên đăng nhập và mật khẩu, server tạo `PHIEN_DANG_NHAP` và đặt `ma_session` trong cookie HttpOnly. Mọi API nhân viên kiểm tra vai trò và trạng thái tài khoản ở backend, thao tác ghi có chống CSRF (E7, N3). Quản lý không mặc nhiên có quyền của bếp và thu ngân, nên API bếp và thu ngân chỉ nhận đúng vai trò của mình.
- Ngôn ngữ nội dung: tham số `lang=vi|en`; server lưu lựa chọn vào `THIET_BI.ngon_ngu` theo `device_token`. Nếu request không có `lang`, dùng lựa chọn đã lưu; thiếu bản tiếng Anh thì trả bản tiếng Việt (B8, N8).
- Mọi thao tác gửi đơn, chốt đơn, đóng phiên chạy trong một giao dịch CSDL (N4).
- Lỗi trả về dạng `{ "code": "...", "message": "..." }` với các mã HTTP sau.

| Mã HTTP | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| 400 | Dữ liệu không hợp lệ | Ghi chú quá 200 ký tự, câu hỏi AI quá 300 ký tự |
| 401 | Chưa đăng nhập hoặc sai thông tin | Sai mã truy cập (kèm số lần còn lại), sai mật khẩu |
| 403 | Không đủ quyền hoặc phiên không còn hiệu lực | Chưa vào bàn, sai vai trò, phiên đã đóng (hoặc phiên không đúng trạng thái cho thao tác gọi món) |
| 404 | Không tìm thấy | Bàn, món, hoá đơn không tồn tại |
| 409 | Xung đột trạng thái | Giá món trong giỏ đã đổi, huỷ món không còn ở Chờ, hoàn tác quá 10 phút, hoá đơn đã được thu ngân khác xác nhận (U011 4a) |
| 422 | Vi phạm quy tắc nghiệp vụ | Quá 20 món mỗi đơn, món đã ẩn hoặc hết, xoá danh mục còn món |
| 429 | Vượt giới hạn | Khoá nhập mã 5 phút (A6), quá 5 đơn mỗi phút (B4), hết 20 lượt hỏi AI (F9), tạm khoá đăng nhập (E6) |

## 6.2 API phía khách

| Phương thức | Đường dẫn | Điều kiện | Use case, yêu cầu | Vào / ra chính |
| --- | --- | --- | --- | --- |
| GET | `/api/menu?ban={ma_ban}&lang=` | Công khai | U001, B1, B2 | Ra: danh mục và món đang Hiện (ảnh, tên, mô tả, giá, thẻ vị, mức cay, tình trạng); món Hết trả kèm cờ để hiển thị mờ. Lỗi: 404 nếu mã QR/bàn không hợp lệ hoặc bàn `Ngừng sử dụng` |
| PUT | `/api/thiet-bi/ngon-ngu` | Công khai, có cookie `device_token` | U001, B8, N8 | Vào: `ngon_ngu` = `vi` hoặc `en`. Lưu vào `THIET_BI`; các API khác không có `lang` dùng giá trị này |
| POST | `/api/phien/vao` | Công khai | U003, A5 đến A7 | Vào: `ma_ban`, `ma_truy_cap`. Ra: xác nhận đã vào phiên. Lỗi: 401 kèm số lần còn lại, 429 kèm `khoa_den` |
| GET | `/api/phien/trang-thai?ban={ma_ban}` | Công khai | U003, U004, A5, A6 | Ra: thiết bị đã vào bàn hay chưa, phiên còn mở hay không, `khoa_den` nếu đang bị khoá nhập mã; giao diện dùng để quyết định hiện M02 hay cho gọi món |
| GET | `/api/phien/don` | Đã vào bàn | U005, B6, B7 | Ra: mọi đơn của bàn, trạng thái từng món, món huỷ kèm lý do, tạm tính không gồm món huỷ |
| POST | `/api/don` | Đã vào bàn, phiên Đang phục vụ | U004, B3 đến B5 | Vào: `ma_yeu_cau`, danh sách `{ma_mon, so_luong, ghi_chu, gia_khach_thay}` (`gia_khach_thay` là giá khách thấy lúc thêm vào giỏ, dùng để phát hiện giá đã đổi theo B4). Ra: đơn đã tạo (ghi kèm `device_token` của thiết bị gửi). Gửi lại cùng `ma_yeu_cau` trả đơn cũ. Lỗi: 409 kèm giá mới, chưa tạo đơn và chờ khách gửi lại; 422, 429 |
| GET | `/api/phien/tam-tinh` | Đã vào bàn | U010, D1 | Ra: tổng tiền tạm các món chưa huỷ |
| POST | `/api/phien/chot` | Đã vào bàn, khách đã xác nhận cảnh báo | U010, D1 đến D3 | Vào: `xac_nhan: true`. Ra: hoá đơn Chờ thanh toán; phiên sang Đã chốt, bàn sang Chờ thanh toán |
| PUT | `/api/hoa-don/{id}/hinh-thuc` | Đã vào bàn, phiên Đã chốt, hoá đơn thuộc phiên của thiết bị | U010, D4 | Vào: `hinh_thuc` = Tiền mặt hoặc Chuyển khoản; ghi vào cả `hinh_thuc_khach_chon` và `hinh_thuc_tt`. Ra: nếu chuyển khoản thì kèm dữ liệu QR VietQR (tài khoản snapshot, số tiền, mã hoá đơn) |
| POST | `/api/hoa-don/{id}/da-chuyen-khoan` | Đã vào bàn, phiên Đã chốt, hoá đơn thuộc phiên của thiết bị | U010, D5 | Ghi `da_bao_da_chuyen_khoan` và thời điểm; không đóng bàn |
| GET | `/api/hoa-don/{id}` | Thiết bị đã từng có `PHIEN_TOKEN` của phiên chứa hoá đơn, kể cả token đã hết hiệu lực; chỉ đọc | U010, U011 | Ra: trạng thái hoá đơn để hiện lời cảm ơn khi đã thanh toán. Không cấp lại quyền gọi món |
| POST | `/api/ai/goi-y` | Công khai, tính lượt theo thiết bị | U006, F1 đến F4, F6 đến F9 | Vào: `khau_vi[]`, `che_do_an`, `ngan_sach`, `ghi_chu`, `lang`. Ra: tối đa 5 món kèm lý do và lưu ý dị ứng; lỗi AI hoặc quá 10 giây thì trả gợi ý dự phòng kèm cờ |
| POST | `/api/ai/hoi-dap` | Công khai, tính lượt theo thiết bị | U007, F5 đến F9 | Vào: `ma_mon`, `cau_hoi` (tối đa 300 ký tự), `lang`. Ra: câu trả lời; câu hỏi dị ứng trả câu cố định |

## 6.3 API phía nhân viên

| Phương thức | Đường dẫn | Vai trò | Use case, yêu cầu | Vào / ra chính |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/dang-nhap` | Công khai | U014, E6 | Vào: `ten_dang_nhap`, `mat_khau`. Ra: vai trò, cờ `can_doi_mat_khau`. Lỗi chung khi sai; tạm khoá sau 5 lần sai kèm thời gian còn lại |
| POST | `/api/auth/dang-xuat` | Mọi nhân viên | U014 | Xoá phiên đăng nhập |
| POST | `/api/auth/doi-mat-khau` | Mọi nhân viên | U014 | Vào: mật khẩu cũ và mới; bỏ cờ bắt đổi mật khẩu |
| GET | `/api/bep/mon?tab=dang-xu-ly` hoặc `?tab=vua-xong` | Bếp | U008, C1, C2 | Ra: món chưa xong theo thứ tự gửi kèm bàn, số lượng, ghi chú, nhãn Mới; tab Vừa xong trong 10 phút |
| PATCH | `/api/mon-trong-don/{id}/trang-thai` | Bếp | U008, C3 | Vào: `trang_thai` (Đang làm, Xong, hoặc hoàn tác Xong về Đang làm trong 10 phút). Lỗi 409 khi sai thứ tự hoặc quá hạn |
| POST | `/api/mon-trong-don/{id}/huy` | Bếp, thu ngân | U009, C5 | Vào: `ly_do`. Chỉ món đang Chờ; ghi người huỷ, lý do, thời điểm |
| PATCH | `/api/bep/mon/{id}/tinh-trang` | Bếp | U008, C4 | Vào: `tinh_trang` Còn hoặc Hết. Ra: khi Hết kèm danh sách món đang Chờ của món đó để huỷ |
| GET | `/api/ban` | Thu ngân | U002, U011 | Ra: danh sách bàn, trạng thái, mã truy cập của phiên mở, cờ đã báo chuyển khoản |
| POST | `/api/ban/{id}/mo` | Thu ngân | U002, A3 | Chỉ bàn Trống. Ra: phiên mới và mã truy cập 6 chữ số |
| POST | `/api/phien/{id}/cap-ma-moi` | Thu ngân | U002, A4 | Ra: mã mới; mã cũ và token cũ bị thu hồi |
| GET | `/api/phien/{id}/don` | Thu ngân | U009, U011 | Ra: các đơn và món của bàn (chế độ Đơn của bàn ở M10) |
| GET | `/api/ban/{id}/hoa-don` | Thu ngân | U011 | Ra: hoá đơn Chờ thanh toán của bàn (chế độ Hoá đơn của bàn ở M10) |
| PATCH | `/api/hoa-don/{id}/hinh-thuc` | Thu ngân | U011 (kịch bản 4b) | Vào: `hinh_thuc`. Chỉ đổi `hinh_thuc_tt`, giữ nguyên `hinh_thuc_khach_chon` để lưu vết việc đổi |
| POST | `/api/hoa-don/{id}/xac-nhan` | Thu ngân | U011, D6, D7 | Ghi Đã thanh toán, `nguoi_xac_nhan`, `thoi_gian_xac_nhan`; đóng phiên, thu hồi mã và token, bàn về Trống trong một giao dịch. Sau khi commit: phát `hoa_don:cap_nhat` tới phòng phiên trước, rồi phát `phien:thu_hoi` và đưa kết nối ra khỏi phòng |
| POST | `/api/phien/{id}/mo-lai` | Thu ngân | U011, D8 | Vào: `xac_nhan_canh_bao` bắt buộc nếu khách đã báo chuyển khoản. Hoá đơn tạm sang Đã huỷ, phiên và bàn về Đang phục vụ |
| GET, POST | `/api/quan-ly/mon` | Quản lý | U012, E1 | Danh sách có tìm kiếm và lọc danh mục; thêm món (tên, mô tả, nguyên liệu VI/EN, ảnh, giá, danh mục, thẻ vị, mức cay, chế độ ăn, tình trạng, hiển thị) |
| PUT, DELETE | `/api/quan-ly/mon/{id}` | Quản lý | U012, E1, E2 | Sửa món; xoá hẳn nếu chưa từng nằm trong đơn, ngược lại trả 409 và gợi ý chuyển sang Ẩn |
| POST | `/api/quan-ly/anh` | Quản lý | U012, E1, B1 | Vào: tệp ảnh (`multipart/form-data`). Ra: đường dẫn ảnh để điền vào `hinh_anh` khi lưu món |
| PATCH | `/api/quan-ly/mon/{id}/hien-thi` | Quản lý | U012, B2 | Vào: `hien_thi` Hiện hoặc Ẩn |
| GET, POST, PUT, DELETE | `/api/quan-ly/danh-muc[/{id}]` | Quản lý | U012, E8 | Tên VI/EN; xoá danh mục còn món trả 422 |
| GET, POST, PUT, DELETE | `/api/quan-ly/ban[/{id}]` | Quản lý | U013, E3 | Không xoá bàn đang phục vụ hoặc chờ thanh toán; bàn đã từng có hoá đơn chuyển sang Ngừng sử dụng |
| GET, POST | `/api/quan-ly/ban/{id}/qr` | Quản lý | U013, A1, E3 | GET tải ảnh QR; POST tạo lại QR, chỉ khi bàn Trống |
| GET, PUT | `/api/quan-ly/tai-khoan-nhan-tien` | Quản lý | U013, E4 | Ngân hàng, số tài khoản, tên chủ tài khoản |
| GET, POST | `/api/quan-ly/nhan-vien` | Quản lý | U015, E5 | Danh sách và tạo tài khoản (tên đăng nhập, họ tên, vai trò) |
| PATCH | `/api/quan-ly/nhan-vien/{id}/khoa`, `/mo-khoa`, `/vai-tro` | Quản lý | U015, E5 | Khoá, mở khoá, gán vai trò |
| POST | `/api/quan-ly/nhan-vien/{id}/dat-lai-mat-khau` | Quản lý | U015, E5 | Đặt mật khẩu tạm và bật cờ `can_doi_mat_khau` |

## 6.4 Sự kiện thời gian thực (WebSocket)

Dùng Socket.IO; WebSocket chỉ để thông báo, trạng thái chính luôn lấy từ CSDL. Khi mất kết nối rồi có lại, giao diện gọi lại các API GET ở trên để tải lại trạng thái (N5). Thông báo tới giao diện khách và bếp trong 3 giây (N1).

Xác thực kết nối: khách chỉ được vào phòng `phien:{ma_phien}` khi `device_token` có `PHIEN_TOKEN` còn hiệu lực trên phiên đó; nhân viên chỉ được vào phòng `bep` hoặc `thu_ngan` bằng phiên đăng nhập đúng vai trò (bếp vào `bep`, thu ngân vào `thu_ngan`). Khi phát sự kiện `phien:thu_hoi` (token đã bị thu hồi) hoặc phiên đăng nhập hết hạn, server đưa kết nối ra khỏi phòng.

Thứ tự khi đóng phiên (D7, A8): giao dịch đóng phiên cập nhật hoá đơn `Đã thanh toán`, đóng phiên, thu hồi mã và token, bàn về Trống. Sau khi commit, server phát `hoa_don:cap_nhat` tới phòng `phien:{ma_phien}` trước; chỉ sau đó mới phát `phien:thu_hoi` và đưa kết nối ra khỏi phòng. Như vậy khách nhận được trạng thái hoàn tất trước khi mất kết nối.

| Sự kiện | Phòng nhận | Khi nào phát | Nội dung chính |
| --- | --- | --- | --- |
| `don:moi` | `bep` | Khách gửi đơn thành công | Bàn, món, số lượng, ghi chú, thời gian gửi |
| `mon:doi_trang_thai` | `phien:{ma_phien}`, `bep` | Bếp đổi trạng thái, hoàn tác hoặc nhân viên huỷ món | Mã món trong đơn, trạng thái mới, lý do huỷ nếu có |
| `mon:het` | `phien:{ma_phien}`, `bep` | Món chuyển sang Hết hoặc Còn | Mã món, tình trạng |
| `ban:doi_trang_thai` | `thu_ngan` | Mở bàn, chốt đơn, đóng phiên, mở lại phiên, khách báo đã chuyển khoản | Bàn, trạng thái mới, cờ đã báo chuyển khoản |
| `hoa_don:cap_nhat` | `phien:{ma_phien}` | Thu ngân xác nhận (phát trước `phien:thu_hoi`) hoặc mở lại phiên | Trạng thái hoá đơn để khách hiện lời cảm ơn hoặc quay lại gọi món |
| `phien:thu_hoi` | `phien:{ma_phien}` | Cấp mã mới hoặc sau khi đã phát `hoa_don:cap_nhat` khi đóng phiên | Token của thiết bị mất hiệu lực, khách cần nhập lại mã |

---

*ĐH Khoa học Tự nhiên TPHCM │ Bộ môn Công nghệ phần mềm*
