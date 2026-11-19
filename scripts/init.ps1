<#
.SYNOPSIS
  Membuat file .env dari .env.example dan mengisi setiap CHANGE_ME dengan secret acak.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\init.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'
$template = Join-Path $root '.env.example'

if (Test-Path $envFile) {
    Write-Host ".env sudah ada, tidak ditimpa. Hapus manual jika ingin generate ulang." -ForegroundColor Yellow
    exit 0
}

$rng = New-Object System.Security.Cryptography.RNGCryptoServiceProvider
function New-Secret {
    $bytes = New-Object byte[] 32
    $rng.GetBytes($bytes)
    ($bytes | ForEach-Object { $_.ToString('x2') }) -join ''
}

$content = [IO.File]::ReadAllText($template)
$content = [regex]::Replace($content, 'CHANGE_ME', { param($m) New-Secret })
# UTF-8 tanpa BOM dan line ending LF agar terbaca konsisten oleh docker compose.
$content = $content -replace "`r`n", "`n"
[IO.File]::WriteAllText($envFile, $content, (New-Object System.Text.UTF8Encoding $false))

foreach ($dir in 'local-files', 'backups') {
    New-Item -ItemType Directory -Force -Path (Join-Path $root $dir) | Out-Null
}

Write-Host ".env berhasil dibuat dengan secret acak." -ForegroundColor Green
Write-Host "PENTING: backup nilai N8N_ENCRYPTION_KEY ke password manager/vault." -ForegroundColor Yellow
