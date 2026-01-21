@echo off
echo ========================================================================
echo Configuring Windows Firewall for Network Access
echo ========================================================================
echo.
echo This script will add firewall rules to allow network access to:
echo   - Frontend (Port 3001)
echo   - UHID Search API (Port 5001)
echo   - Clinical Research API (Port 5003)
echo.
echo ⚠️  This script requires Administrator privileges
echo.
pause

echo.
echo Adding firewall rules...
echo.

netsh advfirewall firewall add rule name="Lab Search Frontend" dir=in action=allow protocol=TCP localport=3001
if %ERRORLEVEL% EQU 0 (
    echo ✅ Frontend port 3001 - Rule added successfully
) else (
    echo ❌ Failed to add rule for port 3001
)

netsh advfirewall firewall add rule name="UHID Search API" dir=in action=allow protocol=TCP localport=5001
if %ERRORLEVEL% EQU 0 (
    echo ✅ UHID API port 5001 - Rule added successfully
) else (
    echo ❌ Failed to add rule for port 5001
)

netsh advfirewall firewall add rule name="Clinical Research API" dir=in action=allow protocol=TCP localport=5003
if %ERRORLEVEL% EQU 0 (
    echo ✅ Clinical API port 5003 - Rule added successfully
) else (
    echo ❌ Failed to add rule for port 5003
)

echo.
echo ========================================================================
echo Firewall Configuration Complete
echo ========================================================================
echo.
echo Your services are now accessible on the network at:
echo   http://172.17.80.1:3001/uhid-search
echo   http://172.17.80.1:3001/clinical-research
echo.
pause
