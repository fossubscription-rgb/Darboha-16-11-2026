$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$desktop = [Environment]::GetFolderPath("Desktop")
$shell = New-Object -ComObject WScript.Shell

$app = $shell.CreateShortcut((Join-Path $desktop "FOS SchoolNotify.lnk"))
$app.TargetPath = Join-Path $root "Start_SchoolNotify.bat"
$app.WorkingDirectory = $root
$app.WindowStyle = 1
$app.Description = "Start Finland Oman School SchoolNotify on this computer"
$app.Save()

$browser = $shell.CreateShortcut((Join-Path $desktop "Open FOS SchoolNotify.lnk"))
$browser.TargetPath = "http://127.0.0.1:43123"
$browser.Description = "Open SchoolNotify in the default browser"
$browser.Save()

Write-Host "Desktop shortcuts created."
