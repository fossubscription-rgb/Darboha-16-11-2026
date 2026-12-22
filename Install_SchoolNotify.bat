@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Install FOS SchoolNotify
echo Finland Oman School - SchoolNotify local installation
echo This installer does not send WhatsApp messages.
echo.

set "PATH=%ProgramFiles%\nodejs;%ProgramFiles(x86)%\nodejs;%LOCALAPPDATA%\Programs\nodejs;%PATH%"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js LTS is required.
  echo Install it from https://nodejs.org/ then run this installer again.
  start "" https://nodejs.org/en/download
  pause
  exit /b 1
)

set "CHROME="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME=1"
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME=1"
if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "CHROME=1"
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "CHROME=1"
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "CHROME=1"
if not defined CHROME (
  echo Google Chrome or Microsoft Edge is required for QR Code and Mobile Number pairing.
  echo Install Chrome, then run this installer again.
  start "" https://www.google.com/chrome/
  pause
  exit /b 1
)

if not exist "local-secrets.env" if exist "local-secrets.env.example" copy /Y "local-secrets.env.example" "local-secrets.env" >nul

set "DATA=%LOCALAPPDATA%\FOS-SchoolNotify"
if not exist "%DATA%\logs" mkdir "%DATA%\logs"
if not exist "%DATA%\backups" mkdir "%DATA%\backups"
if not exist "%DATA%\pglite" mkdir "%DATA%\pglite"
icacls "%DATA%" /inheritance:r /grant:r "%USERNAME%:(OI)(CI)F" >nul

echo Installing application dependencies. Internet is required the first time.
set "PUPPETEER_SKIP_DOWNLOAD=true"
call npm.cmd install --no-audit --no-fund
if errorlevel 1 (
  echo Dependency installation failed. Check the internet connection and run this installer again.
  pause
  exit /b 1
)

echo Building SchoolNotify.
set "SCHOOLNOTIFY_LOCAL=1"
set "SCHOOLNOTIFY_DATA_DIR=%DATA%"
set "DATABASE_URL="
set "CURSOR_APP_ID="
call npm.cmd run build
if errorlevel 1 (
  echo Build failed. See the messages above.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Create_Desktop_Shortcut.ps1"
if errorlevel 1 echo The desktop shortcut could not be created. You can still start SchoolNotify with Start_SchoolNotify.bat.

echo.
echo Installation finished. No WhatsApp messages were sent.
echo Start the portal with the desktop shortcut or Start_SchoolNotify.bat.
echo Local data folder: %DATA%
pause
