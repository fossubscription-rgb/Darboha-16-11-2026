@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0."
echo Rebuilding FOS_SchoolNotify_Windows.zip from the downloaded parts.
if not exist "FOS_SchoolNotify_Windows.zip.part1" (
  echo Download every part file into this same folder first.
  pause
  exit /b 1
)
set "LIST="
set "INDEX=1"
:collect
if exist "FOS_SchoolNotify_Windows.zip.part!INDEX!" (
  if defined LIST (
    set "LIST=!LIST!+FOS_SchoolNotify_Windows.zip.part!INDEX!"
  ) else (
    set "LIST=FOS_SchoolNotify_Windows.zip.part!INDEX!"
  )
  set /a INDEX+=1
  goto collect
)
copy /b !LIST! FOS_SchoolNotify_Windows.zip >nul
if not exist "FOS_SchoolNotify_Windows.zip" (
  echo The ZIP could not be rebuilt.
  pause
  exit /b 1
)
echo Created FOS_SchoolNotify_Windows.zip
echo Right-click that ZIP and choose Extract All.
pause
