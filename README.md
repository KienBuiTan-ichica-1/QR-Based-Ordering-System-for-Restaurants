# QR-Based Ordering System for Restaurants

Hệ thống quản lý bàn, gọi món bằng mã QR và tư vấn món ăn bằng AI cho quán ăn — khách quét mã QR tại bàn, xem thực đơn song ngữ (VI/EN), nhờ AI gợi ý hoặc giải đáp về món, nhập mã bàn để gọi món ngay trên điện thoại; đơn chuyển tới bếp theo thời gian thực và thu ngân chốt hoá đơn theo bàn.

Môn: **Nhập môn Công nghệ phần mềm** — Quy trình phát triển: **Waterfall**.

## Tài liệu

| Tài liệu | Đường dẫn |
|---|---|
| Đề xuất dự án (PA1) | [PA1/ProjectProposal.md](./PA1/ProjectProposal.md) |
| Phân tích yêu cầu (PA2) | [PA2/AnalysisReport.md](./PA2/AnalysisReport.md) |
| Tài liệu thiết kế (PA3) | [PA3/ThietKe (2).md](./PA3/ThietKe%20(2).md) |
| Tài liệu kiểm thử (PA4) | [PA4/KiemThu.md](./PA4/KiemThu.md) |
| Phân công công việc | [PhanCongCongViec.md](./PhanCongCongViec.md) |
| Hướng dẫn triển khai Windows Server | [docs/deployment-windows.md](./docs/deployment-windows.md) |

## Công nghệ đã chốt (G0)

- **Ngôn ngữ:** TypeScript cho cả Frontend (`/client`), Backend (`/server`) và DB (`/db`).
- **Frontend:** React + Vite + TypeScript + Tailwind CSS + React Router, `react-i18next`, `socket.io-client`, `qrcode.react`.
- **Backend:** Node.js + Express + TypeScript + Socket.IO; phân tầng `route → controller → service → repository`.
- **CSDL & Migration:** PostgreSQL 16 + **Knex** (`knex` + `pg`) theo đúng 15 bảng, 9 kiểu `ENUM` và các partial unique index ở PA3 mục 4.2.
- **Validate & Bảo mật:** Zod, `helmet`, `bcryptjs`, cookie `HttpOnly` (`ma_session`, `device_token`), chống CSRF (`X-CSRF-Token`), `express-rate-limit`.
- **Upload & Log:** `multer` (lưu ảnh món ở `/server/uploads/mon/`), `pino` (ghi log lỗi, không ghi nội dung câu hỏi AI).
- **Kiểm thử & CI:** Vitest + Supertest, Playwright, ESLint + Prettier, GitHub Actions.
- **Triển khai:** Windows Server + NSSM (Windows Service) + Caddy (HTTPS + WebSocket) + `pg_dump`.

## Cấu trúc kho mã

```text
/client                 Giao diện React (khách M01–M07, bếp/thu ngân M08–M10, quản lý M11–M14)
/server                 API Express + Socket.IO
  /src/middlewares      auth, role, csrf, error (Người C bàn giao cho cả nhóm)
  /src/modules          auth, quan-ly (C) | ban-phien, don, bep, hoa-don (A) | menu, thiet-bi, ai (B)
  /uploads/mon          Thư mục lưu ảnh món
/db                     Knex migrations (15 bảng) & seeds dữ liệu mẫu
/docker                 Khởi tạo PostgreSQL 16 cục bộ (dev + test)
/docs                   Hướng dẫn triển khai Windows Server & script sao lưu
/PA1 .. /PA4            Tài liệu đề xuất, phân tích, thiết kế, kiểm thử
```

## Hướng dẫn chạy cục bộ

### 1. Chuẩn bị biến môi trường

```powershell
Copy-Item .env.example .env
```

### 2. Khởi chạy PostgreSQL bằng Docker

```powershell
npm run db:up
```

### 3. Cài đặt thư viện

```powershell
npm --prefix db install
npm --prefix server install
npm --prefix client install
```

### 4. Chạy migration & dữ liệu mẫu

```powershell
npm run db:migrate
npm run db:seed
```

Tài khoản mẫu sau khi seed (mật khẩu mặc định lấy từ `SEED_DEFAULT_PASSWORD` trong `.env`, mặc định `Password@123`):
- Quản lý: `quanly01`
- Thu ngân: `thungan01`
- Bếp: `bep01`

### 5. Chạy server & client ở chế độ phát triển

```powershell
# Terminal 1 — Backend (http://localhost:4000)
npm run dev:server

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:client
```

### 6. Kiểm tra chất lượng mã & kiểm thử

```powershell
npm run lint
npm run typecheck
npm run test:server
```
