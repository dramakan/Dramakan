@echo off
title VYBE - Windows EXE Builder (Native Notifications + Direct Updater)
color 0E

net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting Administrator permission...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

echo ====================================================
echo   Building VYBE Windows EXE (Notifications + Updater)
echo ====================================================
echo.

taskkill /F /IM VYBE.exe >nul 2>&1
taskkill /F /IM "VYBE-Portable-1.0.0.exe" >nul 2>&1

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    pause
    exit /b 1
)

cd /d "%~dp0desktop-win"
if exist "dist" rmdir /s /q "dist"

echo [1/2] Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
)

echo.
echo [2/2] Importing logo & building VYBE-Setup + VYBE-Portable .exe...
call npm run build:win
if %errorlevel% neq 0 (
    echo [ERROR] Windows EXE build failed.
    pause
    exit /b 1
)

ie4uinit.exe -show >nul 2>&1

echo.
echo ====================================================
echo   DONE! Opening desktop-win\dist
echo   (Tip: Install VYBE-Setup-1.0.0.exe for full Windows 11 Notification Center support)
echo ====================================================
start "" "%~dp0desktop-win\dist"
pause
