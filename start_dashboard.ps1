param(
    [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Set-Location $ProjectRoot

function Test-PythonDependencies {
    param([Parameter(Mandatory = $true)][object]$PythonCommand)

    $arguments = @("-c", "import numpy, pandas, h3")
    if ($PythonCommand -is [string]) {
        & $PythonCommand @arguments *> $null
    } else {
        & $PythonCommand[0] @($PythonCommand[1..($PythonCommand.Count - 1)]) @arguments *> $null
    }
    return ($LASTEXITCODE -eq 0)
}

$DashboardVenv = Join-Path $ProjectRoot ".venv-dashboard"
$PythonCommand = $null

if (Test-Path (Join-Path $DashboardVenv "Scripts\python.exe")) {
    $candidate = (Join-Path $DashboardVenv "Scripts\python.exe")
    if (Test-PythonDependencies -PythonCommand $candidate) {
        $PythonCommand = $candidate
    }
}

if (-not $PythonCommand) {
    $pyLauncher = Get-Command py -ErrorAction SilentlyContinue
    if ($pyLauncher) {
        $launcherCommand = @("py", "-3.11")
        & py -3.11 -c "import numpy, pandas, h3" *> $null
        if ($LASTEXITCODE -eq 0) {
            $PythonCommand = $launcherCommand
        }
    }
}

if (-not $PythonCommand) {
    $pythonCommand = Get-Command python -ErrorAction SilentlyContinue
    if ($pythonCommand -and (Test-PythonDependencies -PythonCommand $pythonCommand.Source)) {
        $PythonCommand = $pythonCommand.Source
    }
}

if (-not $PythonCommand) {
    Write-Host "GeoPulse: creating .venv-dashboard and installing dashboard dependencies..." -ForegroundColor Cyan
    $basePython = Get-Command py -ErrorAction SilentlyContinue
    if ($basePython) {
        py -3.11 -m venv $DashboardVenv
    } else {
        python -m venv $DashboardVenv
    }
    if ($LASTEXITCODE -ne 0) {
        throw "Could not create the GeoPulse dashboard Python environment."
    }
    $candidate = Join-Path $DashboardVenv "Scripts\python.exe"
    & $candidate -m pip install numpy pandas h3
    if ($LASTEXITCODE -ne 0) {
        throw "Could not install dashboard Python dependencies."
    }
    $PythonCommand = $candidate
}

Write-Host "GeoPulse: regenerating dashboard data..." -ForegroundColor Cyan
if ($PythonCommand -is [string]) {
    & $PythonCommand "dashboard\build_data.py"
} else {
    & $PythonCommand[0] @($PythonCommand[1..($PythonCommand.Count - 1)]) "dashboard\build_data.py"
}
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
