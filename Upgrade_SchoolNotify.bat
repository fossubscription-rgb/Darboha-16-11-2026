@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Upgrade FOS SchoolNotify
echo Finland Oman School - SchoolNotify upgrade
echo This upgrade keeps the existing database, students, attendance,
echo message history, settings, and message templates.
echo It does not send WhatsApp messages.
echo.

set "DATA=%LOCALAPPDATA%\FOS-SchoolNotify"
if exist "%DATA%\schoolnotify.pid" (
  set /p PID=<"%DATA%\schoolnotify.pid"
  if defined PID taskkill /PID %PID% /T /F >nul 2>nul
  del /q "%DATA%\schoolnotify.pid" >nul 2>nul
)
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":43123 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":43124 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":43125 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul
if exist "%DATA%\cloudflared.pid" (
  set /p TUNNEL_PID=<"%DATA%\cloudflared.pid"
  if defined TUNNEL_PID taskkill /PID %TUNNEL_PID% /T /F >nul 2>nul
)

set "DATA=%LOCALAPPDATA%\FOS-SchoolNotify"
set "TARGET=%LOCALAPPDATA%\FOS-SchoolNotify\app"
if not exist "%DATA%\logs" mkdir "%DATA%\logs"
if not exist "%DATA%\backups" mkdir "%DATA%\backups"
if not exist "%DATA%\pglite" mkdir "%DATA%\pglite"

echo %~dp0 | find /I "OneDrive" >nul
if not errorlevel 1 (
  echo The upgrade package is inside OneDrive.
  echo SchoolNotify will be installed to:
  echo %TARGET%
  echo WhatsApp sessions stay in %DATA%
) else (
  echo Installing the updated program files to:
  echo %TARGET%
)

if not exist "%TARGET%" mkdir "%TARGET%"

if exist "%DATA%\backups" (
  echo Existing school data folder found. It will not be deleted.
)

echo Backing up existing school data before the upgrade.
call "%~dp0Use_Local_Node.bat"
if errorlevel 1 exit /b 1
set "SCHOOLNOTIFY_DATA_DIR=%DATA%"
"%NODE_EXE%" "%~dp0scripts\backup-before-upgrade.mjs"
if errorlevel 1 (
  echo The upgrade stopped because the existing data could not be backed up.
  echo School records were not changed.
  pause
  exit /b 1
)

robocopy "%~dp0." "%TARGET%" /E /XD windows-package windows-package-assets .git .wa-session .wa-temporary .pglite .schoolnotify-data migration-in /XF local-secrets.env *.log /NFL /NDL /NJH /NJS /nc /ns /np
if errorlevel 8 (
  echo The program files could not be copied.
  pause
  exit /b 1
)

if exist "%~dp0local-secrets.env" if not exist "%TARGET%\local-secrets.env" copy /Y "%~dp0local-secrets.env" "%TARGET%\local-secrets.env" >nul
if exist "%TARGET%\local-secrets.env.example" if not exist "%TARGET%\local-secrets.env" copy /Y "%TARGET%\local-secrets.env.example" "%TARGET%\local-secrets.env" >nul

call "%TARGET%\Install_SchoolNotify.bat"
if errorlevel 1 exit /b 1

echo.
echo Upgrade finished. School records in %DATA% were kept.
echo Start SchoolNotify from:
echo %TARGET%\Start_SchoolNotify.bat
echo or the desktop shortcut created by the installer.
pause
