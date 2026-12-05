<#
.SYNOPSIS
  Compiles QuizApp.exe (v1.3.0 Control Center) and QuizApp-Setup.exe (Auto-Updating Windows Installer)
  with /warnaserror and stages all cross-platform GitHub Release assets + SHA256SUMS.txt.
#>
$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$Csc  = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$WpfDir = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\WPF'
$Ico  = Join-Path $Root 'scripts\quizapp.ico'
$ReleaseDir = Join-Path $Root 'release-assets'

if (-not (Test-Path $Csc)) { throw "C# compiler not found at $Csc" }
if (-not (Test-Path $Ico)) { throw "Icon not found at $Ico" }

New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null

$CommonRefs = @(
  "/r:$WpfDir\PresentationCore.dll",
  "/r:$WpfDir\PresentationFramework.dll",
  "/r:$WpfDir\WindowsBase.dll",
  '/r:System.Xaml.dll',
  '/r:System.Net.Http.dll',
  '/r:System.Core.dll',
  '/r:System.dll'
)

Write-Host '[1/3] Compiling QuizApp.exe (Desktop Control Center v1.3.0)...' -ForegroundColor Cyan
$LauncherOut = Join-Path $Root 'QuizApp.exe'
& $Csc /nologo /target:winexe /platform:anycpu /optimize+ /warnaserror `
  "/win32icon:$Ico" "/out:$LauncherOut" @CommonRefs `
  (Join-Path $Root 'scripts\QuizAppLauncher.cs')
if ($LASTEXITCODE -ne 0) { throw 'QuizApp.exe compilation failed' }

Write-Host '[2/3] Compiling QuizApp-Setup.exe (Auto-Updating Windows Installer v1.3.0)...' -ForegroundColor Cyan
$InstallerOut = Join-Path $ReleaseDir 'QuizApp-Setup.exe'
$BrandPng = Join-Path $Root 'src\app\icon.png'
& $Csc /nologo /target:winexe /platform:anycpu /optimize+ /warnaserror `
  "/win32icon:$Ico" "/resource:$BrandPng,QuizApp.IconPng" "/out:$InstallerOut" @CommonRefs `
  '/r:System.Windows.Forms.dll' '/r:System.IO.Compression.FileSystem.dll' `
  (Join-Path $Root 'scripts\QuizAppInstaller.cs')
if ($LASTEXITCODE -ne 0) { throw 'QuizApp-Setup.exe compilation failed' }

Write-Host '[3/3] Staging GitHub Release assets and generating SHA256SUMS.txt...' -ForegroundColor Cyan
Copy-Item -Force $LauncherOut (Join-Path $ReleaseDir 'QuizApp.exe')
Copy-Item -Force (Join-Path $Root 'scripts\install-quizapp.sh') (Join-Path $ReleaseDir 'install-quizapp.sh')
Copy-Item -Force (Join-Path $Root 'Start QuizApp.command') (Join-Path $ReleaseDir 'Start-QuizApp-macOS.command')

$AssetFiles = @('QuizApp-Setup.exe', 'QuizApp.exe', 'install-quizapp.sh', 'Start-QuizApp-macOS.command')
$HashLines = foreach ($name in $AssetFiles) {
  $fp = Join-Path $ReleaseDir $name
  $h = (Get-FileHash -Algorithm SHA256 -Path $fp).Hash.ToLowerInvariant()
  "$h  $name"
}
$SumFile = Join-Path $ReleaseDir 'SHA256SUMS.txt'
[System.IO.File]::WriteAllText($SumFile, ($HashLines -join "`n") + "`n", (New-Object System.Text.UTF8Encoding($false)))

Write-Host ''
Write-Host 'Release build complete!' -ForegroundColor Green
Get-ChildItem -Path $ReleaseDir | Select-Object Name, @{N='SizeKB';E={[math]::Round($_.Length/1KB,1)}} | Format-Table -AutoSize
