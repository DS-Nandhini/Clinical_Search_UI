@echo off
echo ========================================
echo   Clinical Lake - Starting Services
echo ========================================
echo.

cd /d "%~dp0backend"

echo Starting UHID Search API (Port 5001)...
start /min "UHID Search API" python uhid_api_runner.py

echo Starting Clinical Research API v2 - Optimized (Port 5003)...
start /min "Clinical Research API v2" python clinical_research_api_v2.py

echo.
echo Services starting...
timeout /t 3 /nobreak > nul

echo.
echo ========================================
echo   Services Started!
echo ========================================
echo.
echo   UHID Search API:        http://localhost:5001
echo   Clinical Research API:  http://localhost:5003
echo   Frontend:               http://localhost:3001
echo.
echo To start the frontend, run: cd frontend && npm run dev
echo.
pause
