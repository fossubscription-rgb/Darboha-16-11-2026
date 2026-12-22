@echo off
set "PATH=%~dp0runtime\node;%ProgramFiles%\nodejs;%ProgramFiles(x86)%\nodejs;%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if exist "%~dp0runtime\node\node.exe" (
  set "NODE_EXE=%~dp0runtime\node\node.exe"
  set "NPM_CMD=%~dp0runtime\node\npm.cmd"
  exit /b 0
)
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Run Install_SchoolNotify.bat first.
  pause
  exit /b 1
)
for /f "delims=" %%N in ('where node.exe') do if not defined NODE_EXE set "NODE_EXE=%%N"
set "NPM_CMD=npm.cmd"
exit /b 0
