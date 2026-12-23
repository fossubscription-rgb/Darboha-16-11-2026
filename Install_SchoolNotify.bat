@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Install FOS SchoolNotify
echo Finland Oman School - SchoolNotify local installation
echo This installer does not send WhatsApp messages.
echo It does not need Cursor, GitHub, or the published website.
echo.
echo %~dp0 | find /I "OneDrive" >nul
if not errorlevel 1 (
  echo This folder is inside OneDrive. WhatsApp sessions will be stored in:
  echo %LOCALAPPDATA%\FOS-SchoolNotify
  echo For the most reliable connection, extract SchoolNotify outside OneDrive,
  echo for example C:\FOS-SchoolNotify, then run this installer again.
  echo.
)

call "%~dp0Use_Local_Node.bat"
if errorlevel 1 (
  echo Node.js is required and was not found in this package.
  echo Install Node.js LTS from https://nodejs.org/ then run this installer again.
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

set "PUPPETEER_SKIP_DOWNLOAD=true"
if exist "node_modules\next\package.json" (
  echo Application dependencies are already included.
) else (
  echo Installing application dependencies. Internet is required this one time.
  call "%NPM_CMD%" install --no-audit --no-fund
  if errorlevel 1 (
    echo Dependency installation failed. Check the internet connection and run this installer again.
    pause
    exit /b 1
  )
)

if exist ".next\BUILD_ID" (
  echo SchoolNotify is already built.
) else (
  echo Building SchoolNotify.
  set "SCHOOLNOTIFY_LOCAL=1"
  set "SCHOOLNOTIFY_DATA_DIR=%DATA%"
  set "DATABASE_URL="
  set "CURSOR_APP_ID="
  call "%NPM_CMD%" run build
  if errorlevel 1 (
    echo Build failed. See the messages above.
    pause
    exit /b 1
  )
)

echo Checking Windows native dependencies.
"%NODE_EXE%" scripts\verify-windows-native.mjs
if errorlevel 1 (
  echo Installation stopped because a required Windows component is missing.
  echo School records, settings, and the WhatsApp session were not changed.
  pause
  exit /b 1
)

echo Starting SchoolNotify long enough to confirm the backend responds.
set "SCHOOLNOTIFY_LOCAL=1"
set "SCHOOLNOTIFY_DATA_DIR=%DATA%"
set "SCHOOLNOTIFY_HOLD_SENDS=1"
set "DATABASE_URL="
set "CURSOR_APP_ID="
"%NODE_EXE%" scripts\install-health-check.mjs
if errorlevel 1 (
  echo Installation stopped because SchoolNotify did not start.
  echo The startup error is shown above and saved in %DATA%\logs\schoolnotify.log
  echo School records, settings, and the WhatsApp session were not changed.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Create_Desktop_Shortcut.ps1"
if errorlevel 1 echo The desktop shortcut could not be created. You can still start SchoolNotify with Start_SchoolNotify.bat.

echo.
echo Installation finished. The backend responded successfully. No WhatsApp messages were sent.
echo Start the portal with the desktop shortcut FOS SchoolNotify, or Start_SchoolNotify.bat.
echo Stop it with Stop_SchoolNotify.bat.
echo Local data folder: %DATA%
pause
