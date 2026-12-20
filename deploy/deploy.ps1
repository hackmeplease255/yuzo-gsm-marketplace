# TECHFIXUNLOCKER HUB - build and publish to the Debian VPS.
#
#   powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1
#
# Options (all optional):
#   -HostName 153.75.245.38
#   -User root
#   -Key "$env:USERPROFILE\.ssh\techfix_vps"
#
param(
  [string]$HostName = "153.75.245.38",
  [string]$User = "root",
  [string]$Key = (Join-Path $env:USERPROFILE ".ssh\techfix_vps"),
  [string]$AppDir = "/opt/techfixunlocker"
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

if (-not (Test-Path $Key)) { throw "SSH key not found: $Key" }

$sshOpts = @(
  "-i", $Key,
  "-o", "BatchMode=yes",
  "-o", "StrictHostKeyChecking=accept-new",
  "-o", "ConnectTimeout=15"
)
$target = "$User@$HostName"

Write-Host "==> Building production bundle (node-server preset)" -ForegroundColor Cyan
$env:NITRO_PRESET = "node-server"
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
if (-not (Test-Path ".output\server\index.mjs")) { throw ".output/server/index.mjs missing" }
if (-not (Test-Path ".output\public\assets")) { throw ".output/public/assets missing" }

Write-Host "==> Packaging" -ForegroundColor Cyan
$tarball = Join-Path $env:TEMP "techfix-release.tar.gz"
if (Test-Path $tarball) { Remove-Item $tarball -Force }
$tarExe = Join-Path $env:SystemRoot "System32\tar.exe"
if (-not (Test-Path $tarExe)) { $tarExe = "tar" }
& $tarExe -czf $tarball -C .output .
if ($LASTEXITCODE -ne 0) { throw "Packaging failed" }
Write-Host ("    {0} MB" -f [math]::Round((Get-Item $tarball).Length / 1MB, 1))

Write-Host "==> Uploading release" -ForegroundColor Cyan
& scp @sshOpts $tarball "${target}:/tmp/techfix-release.tar.gz"
if ($LASTEXITCODE -ne 0) { throw "Upload failed" }

# Runtime env: only the public Supabase values the SSR needs.
$envLines = Get-Content ".env" | Where-Object {
  $_ -match '^\s*(SUPABASE_URL|SUPABASE_PUBLISHABLE_KEY|SUPABASE_PROJECT_ID)\s*='
}
if (-not $envLines) { throw "No SUPABASE_* values found in .env" }
$envFile = Join-Path $env:TEMP "techfix.env"
$envContent = ($envLines -join "`n") + "`n"
[System.IO.File]::WriteAllText($envFile, $envContent, [System.Text.Encoding]::ASCII)
& scp @sshOpts $envFile "${target}:/tmp/techfix-public.env"
if ($LASTEXITCODE -ne 0) { throw "Env upload failed" }

& scp @sshOpts (Join-Path $PSScriptRoot "activate.sh") "${target}:/tmp/activate.sh"
if ($LASTEXITCODE -ne 0) { throw "Script upload failed" }

& scp @sshOpts (Join-Path $PSScriptRoot "techfix-start.sh") "${target}:/tmp/techfix-start.sh"
if ($LASTEXITCODE -ne 0) { throw "Start script upload failed" }

& scp @sshOpts (Join-Path $PSScriptRoot "techfix-ecosystem.config.cjs") "${target}:/tmp/techfix-ecosystem.config.cjs"
if ($LASTEXITCODE -ne 0) { throw "Ecosystem config upload failed" }

Write-Host "==> Activating release" -ForegroundColor Cyan
& ssh @sshOpts $target "chmod 600 /etc/techfixunlocker.env && bash /tmp/activate.sh"
if ($LASTEXITCODE -ne 0) { throw "Activation failed - check: pm2 logs techfixunlocker --lines 50" }

Write-Host ""
Write-Host "Live: http://$HostName/" -ForegroundColor Green
