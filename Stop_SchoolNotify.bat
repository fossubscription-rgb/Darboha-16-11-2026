@echo off
setlocal EnableExtensions
cd /d "%~dp0."
title Stop FOS SchoolNotify
set "DATA=%LOCALAPPDATA%\FOS-SchoolNotify"
echo Stopping SchoolNotify on this computer.
echo This does not send WhatsApp messages.

if exist "%DATA%\schoolnotify.pid" (
  set /p PID=<"%DATA%\schoolnotify.pid"
  if defined PID taskkill /PID %PID% /T /F >nul 2>nul
  del /q "%DATA%\schoolnotify.pid" >nul 2>nul
)
if exist "%DATA%\cloudflared.pid" (
  set /p TUNNEL_PID=<"%DATA%\cloudflared.pid"
  if defined TUNNEL_PID taskkill /PID %TUNNEL_PID% /T /F >nul 2>nul
  del /q "%DATA%\cloudflared.pid" >nul 2>nul
)

for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":43123 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":43124 .*LISTENING"') do taskkill /PID %%P /T /F >nul 2>nul

echo SchoolNotify is stopped.
echo The local database and WhatsApp session were kept.
pause
