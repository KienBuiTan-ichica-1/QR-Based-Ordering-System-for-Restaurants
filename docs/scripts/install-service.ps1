# Cài đặt backend Node.js chạy nền như Windows Service bằng NSSM (N9)
# Chạy PowerShell với quyền Administrator trên Windows Server.

param(
    [string]$ServiceName = "QROrderingServer",
    [string]$AppDir = "C:\qr-ordering\server",
    [string]$NodeExe = "C:\Program Files\nodejs\node.exe",
    [string]$NssmExe = "C:\tools\nssm\nssm.exe",
    [string]$LogDir = "C:\qr-ordering\logs"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

$entryPoint = Join-Path $AppDir "dist\index.js"

& $NssmExe install $ServiceName $NodeExe $entryPoint
& $NssmExe set $ServiceName AppDirectory $AppDir
& $NssmExe set $ServiceName AppStdout (Join-Path $LogDir "server-stdout.log")
& $NssmExe set $ServiceName AppStderr (Join-Path $LogDir "server-stderr.log")
& $NssmExe set $ServiceName AppRotateFiles 1
& $NssmExe set $ServiceName AppRotateBytes 10485760
& $NssmExe set $ServiceName Start SERVICE_AUTO_START
& $NssmExe start $ServiceName

Write-Host "Service $ServiceName installed and started."
