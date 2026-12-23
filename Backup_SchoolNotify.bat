@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Backup FOS SchoolNotify
call "%~dp0Use_Local_Node.bat"
if errorlevel 1 exit /b 1
set "SCHOOLNOTIFY_DATA_DIR=%LOCALAPPDATA%\FOS-SchoolNotify"
set "SCHOOLNOTIFY_LOCAL=1"
if not exist "%SCHOOLNOTIFY_DATA_DIR%\backups" mkdir "%SCHOOLNOTIFY_DATA_DIR%\backups"
echo Creating a full backup of students, attendance, settings, and message history.
echo Close SchoolNotify first if the backup reports that the database is busy.
"%NODE_EXE%" scripts\backup-schoolnotify.mjs
if errorlevel 1 (
  echo Backup did not finish.
  pause
  exit /b 1
)
echo Backup finished. No WhatsApp messages were sent.
echo Backups are stored in %SCHOOLNOTIFY_DATA_DIR%\backups
pause
