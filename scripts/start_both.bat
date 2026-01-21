@echo off
REM Start Both Backend and Frontend for Lab Search Application
echo Starting Lab Search Application...
echo.

REM Start Backend in a new window
echo Starting Backend (Flask)...
start "Lab Search Backend" cmd /k "cd /d "%~dp0\.." && .venv\Scripts\activate.bat && python backend\lab_search_app.py"

REM Wait a few seconds for backend to start
echo Waiting for backend to initialize...
timeout /t 5 /nobreak > nul

REM Start Frontend in a new window
echo Starting Frontend (React)...
start "Lab Search Frontend" cmd /k "cd /d "%~dp0\..\frontend" && npm run dev"

echo.
echo ========================================
echo Lab Search Application Started!
echo ========================================
echo Backend: http://localhost:5001
echo Frontend: http://localhost:3001
echo.
echo Close this window to keep services running
pause
