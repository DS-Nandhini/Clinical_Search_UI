@echo off
REM Start Lab Results API Server
REM Port: 5002

echo.
echo ============================================================
echo   Starting Lab Results API Server
echo ============================================================
echo.

cd /d "%~dp0backend"

REM Activate virtual environment if it exists
if exist "..\\.venv\\Scripts\\activate.bat" (
    echo Activating virtual environment...
    call "..\\.venv\\Scripts\\activate.bat"
)

echo Starting Lab Results API on port 5002...
echo.
python lab_results_api_runner.py

pause
