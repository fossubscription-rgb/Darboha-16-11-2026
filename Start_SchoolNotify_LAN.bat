@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title FOS SchoolNotify - school network
set "PATH=%ProgramFiles%\nodejs;%ProgramFiles(x86)%\nodejs;%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if not exist ".next\BUILD_ID" (
  echo Run Install_SchoolNotify.bat first.
  pause
  exit /b 1
)

set "SCHOOLNOTIFY_LOCAL=1"
set "SCHOOLNOTIFY_DATA_DIR=%LOCALAPPDATA%\FOS-SchoolNotify"
set "SCHOOLNOTIFY_LAN=1"
set "SCHOOLNOTIFY_HOLD_SENDS="
set "DATABASE_URL="
set "DATABASE_URL_UNPOOLED="
set "CURSOR_APP_ID="
set "PUPPETEER_SKIP_DOWNLOAD=true"
if not exist "%SCHOOLNOTIFY_DATA_DIR%\logs" mkdir "%SCHOOLNOTIFY_DATA_DIR%\logs"

echo School network access is enabled.
echo This computer: http://127.0.0.1:43123
echo Other authorized computers: http://THIS-PC-NAME:43123
echo They must enter the access code stored in:
echo %SCHOOLNOTIFY_DATA_DIR%\lan-access.txt
echo Allow port 43123 only on the private school network firewall.
echo Keep this window open. This startup does not send WhatsApp messages by itself.
start "" "http://127.0.0.1:43123"
node scripts\start-local.mjs
echo SchoolNotify stopped.
pause
