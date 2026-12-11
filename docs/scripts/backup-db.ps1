# Script sao lưu PostgreSQL định kỳ trên Windows Server (N5)
# Đăng ký chạy hàng ngày bằng Windows Task Scheduler (ví dụ 02:00 sáng).

param(
    [string]$PgBinDir = "C:\Program Files\PostgreSQL\16\bin",
    [string]$DbName = "qr_order_prod",
    [string]$DbUser = "qr_user",
    [string]$BackupDir = "C:\qr-ordering\backups",
    [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outputFile = Join-Path $BackupDir "$DbName-$timestamp.dump"
$pgDump = Join-Path $PgBinDir "pg_dump.exe"

# Đặt mật khẩu qua biến môi trường hệ thống PGPASSWORD (không ghi cứng vào file script!)
& $pgDump -U $DbUser -h localhost -F c -f $outputFile $DbName

Write-Host "Backup completed: $outputFile"

# Xoá các bản sao lưu cũ hơn RetentionDays ngày
Get-ChildItem -Path $BackupDir -Filter "$DbName-*.dump" |
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
    Remove-Item -Force
