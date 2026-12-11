# Hướng dẫn triển khai trên Windows Server (C-08 — N3, N5, N9)

## 1. Yêu cầu máy chủ (PA1 mục 3.2)
- Hệ điều hành: Windows Server 2019 / 2022 (tối thiểu 2 vCPU, 4 GB RAM, 40 GB ổ đĩa).
- Phần mềm cần cài:
  1. **Node.js LTS** (v20+ / v22+).
  2. **PostgreSQL 16** (tạo database `qr_order_prod` và user riêng có mật khẩu mạnh).
  3. **NSSM** (Non-Sucking Service Manager) đặt tại `C:\tools\nssm\nssm.exe`.
  4. **Caddy** (reverse proxy tự cấp chứng chỉ HTTPS Let's Encrypt và hỗ trợ WebSocket cho Socket.IO).

## 2. Chuẩn bị mã nguồn và biến môi trường
```powershell
git clone <repo-url> C:\qr-ordering
cd C:\qr-ordering
Copy-Item .env.example .env
```

Chỉnh `.env` cho môi trường production:
- `NODE_ENV=production`
- `PORT=4000`
- `CLIENT_URL=https://quan-an.example.com`
- `COOKIE_SECURE=true`
- `DATABASE_URL=postgres://qr_user:<strong-password>@127.0.0.1:5432/qr_order_prod`
- `AI_API_KEY=<server-only-api-key>` (tuyệt đối không đưa vào frontend hay Git — N3)

## 3. Build và chạy Migration
```powershell
npm --prefix db ci
npm --prefix server ci
npm --prefix client ci

npm --prefix db run migrate
npm --prefix server run build
npm --prefix client run build
```

## 4. Cài dịch vụ nền Windows bằng NSSM (N9)
Chạy PowerShell (Run as Administrator):
```powershell
.\docs\scripts\install-service.ps1
```
Kiểm tra trạng thái dịch vụ: `Get-Service QROrderingServer` và log lỗi tại `C:\qr-ordering\logs\`.

## 5. Cấu hình HTTPS Reverse Proxy với Caddy (N3)
Sao chép [Caddyfile.example](./Caddyfile.example) thành `C:\caddy\Caddyfile`, điền tên miền thật, mở cổng `80` và `443` trên Windows Firewall, rồi chạy Caddy như dịch vụ nền.

## 6. Sao lưu CSDL định kỳ (N5)
Tạo tác vụ định kỳ trong **Windows Task Scheduler** chạy hàng ngày lúc 02:00 sáng:
- Program: `powershell.exe`
- Arguments: `-ExecutionPolicy Bypass -File C:\qr-ordering\docs\scripts\backup-db.ps1`
- Đặt biến môi trường hệ thống `PGPASSWORD` cho tài khoản chạy tác vụ (không lưu mật khẩu trong script).
