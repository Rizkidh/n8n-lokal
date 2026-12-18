<#
.SYNOPSIS
  Backup database PostgreSQL + export workflow & credential (terenkripsi) ke folder backups\<timestamp>.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Invoke-Native {
    & $args[0] $args[1..($args.Length - 1)]
    if ($LASTEXITCODE -ne 0) { throw "Perintah gagal: $($args -join ' ')" }
}

# Baca nilai yang dibutuhkan dari .env
$envVars = @{}
Get-Content .env | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
    $k, $v = $_ -split '=', 2
    $envVars[$k.Trim()] = $v.Trim()
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$dest = Join-Path $root "backups\$stamp"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

Write-Host "[1/3] Dump database..."
Invoke-Native docker compose exec -T postgres pg_dump -U $envVars['POSTGRES_USER'] -d $envVars['POSTGRES_DB'] -Fc -f /tmp/n8n.dump
Invoke-Native docker compose cp postgres:/tmp/n8n.dump "$dest\n8n.dump"
Invoke-Native docker compose exec -T postgres rm -f /tmp/n8n.dump

Write-Host "[2/3] Export workflow & credential..."
Invoke-Native docker compose exec -T n8n sh -c "rm -rf /tmp/export && n8n export:workflow --backup --output=/tmp/export/workflows/ && (n8n export:credentials --backup --output=/tmp/export/credentials/ || echo 'Tidak ada credential untuk diekspor')"
Invoke-Native docker compose cp n8n:/tmp/export/. "$dest"
Invoke-Native docker compose exec -T n8n rm -rf /tmp/export

Write-Host "[3/3] Selesai: $dest" -ForegroundColor Green
Write-Host "Credential tetap terenkripsi; restore butuh N8N_ENCRYPTION_KEY yang sama."
