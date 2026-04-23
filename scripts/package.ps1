$ErrorActionPreference = 'Stop'
$projectRoot = Resolve-Path "$PSScriptRoot\.."
$distPath = Join-Path $projectRoot 'dist'
$zipPath = Join-Path $distPath 'icysense-v1.zip'

if (!(Test-Path $distPath)) {
  New-Item -ItemType Directory -Path $distPath | Out-Null
}

if (Test-Path $zipPath) {
  Remove-Item $zipPath -Force
}

Compress-Archive -Path (Join-Path $projectRoot '*') -DestinationPath $zipPath -Force
Write-Host "Created: $zipPath" -ForegroundColor Green
