<#
.SYNOPSIS
  Restore database dari file dump hasil scripts\backup.ps1.
  SEMUA data di database saat ini akan diganti.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\restore.ps1 -DumpFile backups\20261028-120000\n8n.dump
#>
param(
    [Parameter(Mandatory = $true)][string]$DumpFile
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Invoke-Native {
    & $args[0] $args[1..($args.Length - 1)]
    if ($LASTEXITCODE -ne 0) { throw "Perintah gagal: $($args -join ' ')" }
}

if (-not (Test-Path $DumpFile)) { throw "File tidak ditemukan: $DumpFile" }

$envVars = @{}
Get-Content .env | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
    $k, $v = $_ -split '=', 2
    $envVars[$k.Trim()] = $v.Trim()
}

$answer = Read-Host "Database '$($envVars['POSTGRES_DB'])' akan DITIMPA. Ketik 'yes' untuk lanjut"
if ($answer -ne 'yes') { Write-Host 'Dibatalkan.'; exit 1 }

Write-Host "[1/4] Menghentikan semua service..."
Invoke-Native docker compose stop

Write-Host "[2/4] Menyalakan postgres saja..."
Invoke-Native docker compose up -d --wait postgres

Write-Host "[3/4] Restore database..."
Invoke-Native docker compose cp $DumpFile postgres:/tmp/n8n.dump
Invoke-Native docker compose exec -T postgres pg_restore -U $envVars['POSTGRES_USER'] -d $envVars['POSTGRES_DB'] --clean --if-exists --no-owner --role=$($envVars['POSTGRES_NON_ROOT_USER']) /tmp/n8n.dump
Invoke-Native docker compose exec -T postgres rm -f /tmp/n8n.dump

Write-Host "[4/4] Menyalakan kembali stack..."
Invoke-Native docker compose up -d

Write-Host "Restore selesai." -ForegroundColor Green
