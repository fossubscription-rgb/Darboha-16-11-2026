@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Migrate SchoolNotify data
call "%~dp0Use_Local_Node.bat"
if errorlevel 1 exit /b 1
echo This copies existing SchoolNotify records into the local database.
echo It does not send WhatsApp messages and does not change the published portal.
echo Close SchoolNotify before continuing.
echo.
set "FROM=%~dp0migration-in"
if not exist "%FROM%" mkdir "%FROM%"
echo Put one of these in:
echo %FROM%
echo   schoolnotify-backup.json
echo   or students.xlsx, attendance.xlsx, history.xlsx, settings.json
echo.
pause
set "SCHOOLNOTIFY_DATA_DIR=%LOCALAPPDATA%\FOS-SchoolNotify"
"%NODE_EXE%" scripts\migrate-schoolnotify.mjs --from "%FROM%" --confirm
if errorlevel 1 (
  echo Migration did not finish.
  pause
  exit /b 1
)
echo Migration finished. No messages were sent.
pause
