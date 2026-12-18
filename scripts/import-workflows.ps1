<#
.SYNOPSIS
  Import semua file *.workflow.json dari repo ke service n8n.
.DESCRIPTION
  Default: import tanpa publish. Tambahkan -Publish untuk publish workflow setelah import.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\import-workflows.ps1
  powershell -ExecutionPolicy Bypass -File scripts\import-workflows.ps1 -Publish
#>
param(
  [string]$WorkflowDir = 'workflows',
  [string]$Service = 'n8n',
  [switch]$Publish,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Invoke-Native {
  & $args[0] $args[1..($args.Length - 1)]
  if ($LASTEXITCODE -ne 0) { throw "Perintah gagal: $($args -join ' ')" }
}

if (-not (Test-Path $WorkflowDir)) {
  throw "Folder tidak ditemukan: $WorkflowDir"
}

$files = Get-ChildItem -Path $WorkflowDir -Recurse -File -Filter '*.workflow.json' |
  Sort-Object FullName

if ($files.Count -eq 0) {
  throw "Tidak ada file *.workflow.json di $WorkflowDir"
}

Write-Host "Ditemukan $($files.Count) workflow JSON."

if ($DryRun) {
  Write-Host 'Mode dry-run. Tidak ada perubahan di server.' -ForegroundColor Yellow
  $files | ForEach-Object { Write-Host "- $($_.FullName)" }
  exit 0
}

Write-Host "[1/3] Cek service '$Service'..."
Invoke-Native docker compose exec -T $Service n8n --version | Out-Null

$tmpDir = '/tmp/repo-workflows-import'
try {
  Write-Host '[2/3] Import workflow...'
  Invoke-Native docker compose exec -T $Service sh -lc "rm -rf '$tmpDir' && mkdir -p '$tmpDir'"

  $total = $files.Count
  $i = 0
  foreach ($file in $files) {
    $i++
    $target = "$tmpDir/$i-$($file.Name)"

    Write-Host "[$i/$total] Import: $($file.FullName)"
    Invoke-Native docker compose cp $file.FullName "$Service`:$target"
    Invoke-Native docker compose exec -T $Service n8n import:workflow --input=$target | Out-Null

    # Error workflow wajib published agar bisa dipanggil; workflow tanpa trigger selain manual tidak bisa di-publish
    $wf = Get-Content $file.FullName -Raw | ConvertFrom-Json
    $tipe = @($wf.nodes | ForEach-Object { $_.type })
    $isErrorWf = $tipe -contains 'n8n-nodes-base.errorTrigger'
    if ($Publish -or $isErrorWf) {
      if (-not $wf.id) {
        Write-Host '      lewati publish: field id tidak ditemukan' -ForegroundColor Yellow
      }
      elseif (-not ($tipe | Where-Object { $_ -like '*Trigger' -and $_ -ne 'n8n-nodes-base.manualTrigger' })) {
        Write-Host '      lewati publish: hanya punya trigger manual' -ForegroundColor Yellow
      }
      else {
        Invoke-Native docker compose exec -T $Service n8n publish:workflow --id=$($wf.id) | Out-Null
        Write-Host "      publish: $($wf.id)"
      }
    }
  }

  Write-Host '[3/3] Selesai.' -ForegroundColor Green
  Write-Host 'Tips: restart worker agar pakai versi terbaru -> docker compose restart n8n-worker'
}
finally {
  try {
    Invoke-Native docker compose exec -T $Service sh -lc "rm -rf '$tmpDir'" | Out-Null
  }
  catch {
    # abaikan cleanup error
  }
}
