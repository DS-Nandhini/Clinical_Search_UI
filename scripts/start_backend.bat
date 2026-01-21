@echo off
REM Start Flask Backend for Lab Search Application
echo Starting Lab Search Backend...
cd /d "%~dp0\.."
call .venv\Scripts\activate.bat
python backend\lab_search_app.py
pause
