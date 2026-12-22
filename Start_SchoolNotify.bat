@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title FOS SchoolNotify
set "PATH=%ProgramFiles%\nodejs;%ProgramFiles(x86)%\nodejs;%LOCALAPPDATA%\Programs\nodejs;%PATH%"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js LTS is required. Run Install_SchoolNotify.bat first.
  pause
  exit /b 1
)
if not exist "node_modules\next\package.json" (
  echo Dependencies are missing. Run Install_SchoolNotify.bat first.
  pause
  exit /b 1
)
if not exist ".next\BUILD_ID" (
  echo SchoolNotify has not been built yet. Run Install_SchoolNotify.bat first.
  pause
  exit /b 1
)

set "SCHOOLNOTIFY_LOCAL=1"
set "SCHOOLNOTIFY_DATA_DIR=%LOCALAPPDATA%\FOS-SchoolNotify"
set "SCHOOLNOTIFY_LAN="
set "SCHOOLNOTIFY_HOLD_SENDS="
set "DATABASE_URL="
set "DATABASE_URL_UNPOOLED="
set "CURSOR_APP_ID="
set "PUPPETEER_SKIP_DOWNLOAD=true"
if not exist "%SCHOOLNOTIFY_DATA_DIR%\logs" mkdir "%SCHOOLNOTIFY_DATA_DIR%\logs"

echo Starting SchoolNotify on this computer only.
echo Open http://127.0.0.1:43123
echo Keep this window open while using SchoolNotify.
echo This startup does not send WhatsApp messages by itself.
start "" "http://127.0.0.1:43123"
node scripts\start-local.mjs
echo SchoolNotify stopped.
pause
