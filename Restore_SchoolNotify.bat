@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Restore FOS SchoolNotify
call "%~dp0Use_Local_Node.bat"
if errorlevel 1 exit /b 1
set "SCHOOLNOTIFY_DATA_DIR=%LOCALAPPDATA%\FOS-SchoolNotify"
set "SCHOOLNOTIFY_LOCAL=1"
echo Restore replaces the local students, attendance, settings, and message history.
echo Close SchoolNotify before restoring.
echo Restore does not send WhatsApp messages.
echo.
set "FILE="
set /p FILE=Paste the full path of schoolnotify-backup.json, then press Enter: 
if not exist "%FILE%" (
  echo Backup file was not found.
  pause
  exit /b 1
)
echo.
choice /C YN /M "Restore this backup now"
if errorlevel 2 exit /b 0
"%NODE_EXE%" scripts\restore-schoolnotify.mjs "%FILE%" --confirm
if errorlevel 1 (
  echo Restore did not finish.
  pause
  exit /b 1
)
echo Restore finished. Start SchoolNotify and check the records.
pause
