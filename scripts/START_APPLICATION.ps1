# PowerShell script to start Lab Search Application
# This script starts both backend and frontend in separate windows

Write-Host "======================================" -ForegroundColor Cyan
Write-Host "  Lab Search Application Startup" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Get the script directory and set to project root
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir
Set-Location $projectRoot

# Start Backend (Flask)
Write-Host "[1/2] Starting Backend (Flask API)..." -ForegroundColor Yellow
$backendScript = @"
Set-Location '$projectRoot'
.\.venv\Scripts\Activate.ps1
python backend\lab_search_app.py
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendScript -WindowStyle Normal

# Wait for backend to initialize
Write-Host "      Waiting for backend to initialize..." -ForegroundColor Gray
Start-Sleep -Seconds 5

# Start Frontend (React + Vite)
Write-Host "[2/2] Starting Frontend (React + Vite)..." -ForegroundColor Yellow
$frontendScript = @"
Set-Location '$projectRoot\frontend'
npm run dev
"@

Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendScript -WindowStyle Normal

# Display status
Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "  Application Started Successfully!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
Write-Host "Local Access:" -ForegroundColor Yellow
Write-Host "  Backend API:  " -NoNewline
Write-Host "http://localhost:5001" -ForegroundColor Cyan
Write-Host "  Frontend UI:  " -NoNewline
Write-Host "http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Network Access (from other devices):" -ForegroundColor Yellow
Write-Host "  Backend API:  " -NoNewline
Write-Host "http://10.10.15.4:5001" -ForegroundColor Green
Write-Host "  Frontend UI:  " -NoNewline
Write-Host "http://10.10.15.4:3001" -ForegroundColor Green
Write-Host ""
Write-Host "Both services are running in separate windows." -ForegroundColor Gray
Write-Host "Close the PowerShell windows to stop the services." -ForegroundColor Gray
Write-Host ""
Write-Host "Press any key to exit this window (services will continue)..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
