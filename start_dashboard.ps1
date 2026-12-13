param(
    [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Set-Location $ProjectRoot
Write-Host "GeoPulse: regenerating dashboard data..." -ForegroundColor Cyan
python "dashboard\build_data.py"
if ($LASTEXITCODE -ne 0) {
    throw "Dashboard data generation failed."
}

Set-Location (Join-Path $ProjectRoot "dashboard")
if (-not (Test-Path "node_modules")) {
    Write-Host "GeoPulse: installing dashboard dependencies..." -ForegroundColor Cyan
    npm.cmd install
    if ($LASTEXITCODE -ne 0) {
        throw "Dashboard dependency installation failed."
    }
}

Write-Host "GeoPulse: starting the dashboard..." -ForegroundColor Cyan
if ($NoOpen) {
    npm.cmd run dev
} else {
    npm.cmd run dev -- --open
}
