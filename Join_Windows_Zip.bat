@echo off
setlocal EnableExtensions
cd /d "%~dp0"
echo Rebuilding FOS_SchoolNotify_Windows.zip from the downloaded parts.
if not exist "FOS_SchoolNotify_Windows.zip.part1" (
  echo Download every part file into this same folder first.
  pause
  exit /b 1
)
copy /b FOS_SchoolNotify_Windows.zip.part1+FOS_SchoolNotify_Windows.zip.part2+FOS_SchoolNotify_Windows.zip.part3 FOS_SchoolNotify_Windows.zip >nul
if not exist "FOS_SchoolNotify_Windows.zip" (
  echo The ZIP could not be rebuilt.
  pause
  exit /b 1
)
echo Created FOS_SchoolNotify_Windows.zip
echo Right-click that ZIP and choose Extract All.
pause
