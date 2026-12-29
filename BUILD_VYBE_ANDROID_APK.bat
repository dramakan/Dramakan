@echo off
setlocal EnableDelayedExpansion
title VYBE - Android APK Builder (Auto-JDK 17 + Native Notifications)
color 0E
echo ====================================================
echo   Building VYBE Android APK (Native Notifications + Updater)
echo ====================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    pause
    exit /b 1
)

:: 1. Auto-detect Android SDK
if "%ANDROID_HOME%"=="" (
    if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
)
if "%ANDROID_HOME%"=="" (
    if exist "C:\Android\Sdk" set "ANDROID_HOME=C:\Android\Sdk"
)
if "%ANDROID_HOME%"=="" (
    if exist "D:\Android\Sdk" set "ANDROID_HOME=D:\Android\Sdk"
)
if "%ANDROID_HOME%"=="" (
    echo [ERROR] Android SDK not found on this PC.
    echo Tip: Push this repo to GitHub and run Actions -^> "Build VYBE (Windows EXE + Android APK)"!
    pause
    exit /b 1
)
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
echo [OK] ANDROID_HOME = %ANDROID_HOME%

:: 2. Auto-detect JDK 17 / Android Studio JBR anywhere on the PC
set "FOUND_JAVA="
if not "%JAVA_HOME%"=="" (
    if exist "%JAVA_HOME%\bin\java.exe" set "FOUND_JAVA=%JAVA_HOME%"
)

:: Check our portable JDK cache first
if "%FOUND_JAVA%"=="" (
    for /d %%D in ("%~dp0android-apk\.jdk\jdk-17*" "%~dp0android-apk\.jdk\jdk*") do (
        if exist "%%~fD\bin\java.exe" set "FOUND_JAVA=%%~fD"
    )
)

:: Check Android Studio JBR / JRE & common JDK install folders
if "%FOUND_JAVA%"=="" (
    for %%P in (
        "C:\Program Files\Android\Android Studio\jbr"
        "C:\Program Files\Android\Android Studio\jre"
        "D:\Android Studio\jbr"
        "D:\Program Files\Android\Android Studio\jbr"
        "%LOCALAPPDATA%\Programs\Android Studio\jbr"
    ) do (
        if "!FOUND_JAVA!"=="" if exist "%%~P\bin\java.exe" set "FOUND_JAVA=%%~P"
    )
)

if "%FOUND_JAVA%"=="" (
    for /d %%D in (
        "C:\Program Files\Eclipse Adoptium\jdk-17*"
        "C:\Program Files\Java\jdk-17*"
        "C:\Program Files\Microsoft\jdk-17*"
        "C:\Program Files\Zulu\zulu-17*"
        "C:\Program Files\Eclipse Adoptium\jdk-21*"
        "C:\Program Files\Java\jdk-21*"
    ) do (
        if "!FOUND_JAVA!"=="" if exist "%%~fD\bin\java.exe" set "FOUND_JAVA=%%~fD"
    )
)

:: 3. If Java is still missing, automatically download Portable Temurin JDK 17 (~180 MB, one-time)
if "%FOUND_JAVA%"=="" (
    echo.
    echo [INFO] Java JDK 17 was not found on this PC.
    echo [INFO] Downloading official portable Eclipse Temurin JDK 17 automatically (one-time)...
    mkdir "%~dp0android-apk\.jdk" >nul 2>&1
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
      "$ProgressPreference='SilentlyContinue'; $url='https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse'; $zip='%~dp0android-apk\.jdk\jdk17.zip'; Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing; Expand-Archive -Path $zip -DestinationPath '%~dp0android-apk\.jdk' -Force; Remove-Item $zip -Force"
    for /d %%D in ("%~dp0android-apk\.jdk\jdk*") do (
        if exist "%%~fD\bin\java.exe" set "FOUND_JAVA=%%~fD"
    )
)

if "%FOUND_JAVA%"=="" (
    echo [ERROR] Could not locate or download JDK 17.
    echo Install Temurin JDK 17 from https://adoptium.net/ and re-run this script.
    pause
    exit /b 1
)

set "JAVA_HOME=%FOUND_JAVA%"
set "PATH=%JAVA_HOME%\bin;%PATH%"
echo [OK] JAVA_HOME = %JAVA_HOME%
echo.

cd /d "%~dp0android-apk"

echo [1/2] Installing Capacitor plugins (Local + Push Notifications)...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
)

echo.
echo [2/2] Configuring VYBE native notifications, updater & compiling APK...
call npm run build:apk
if %errorlevel% neq 0 (
    echo [ERROR] APK build failed.
    pause
    exit /b 1
)

echo.
echo ====================================================
echo   DONE! Opening android-apk\dist
echo ====================================================
start "" "%~dp0android-apk\dist"
pause
