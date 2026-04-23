$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot\..

$port = 8080
Write-Host "Starting IcySense on http://localhost:$port" -ForegroundColor Cyan

Start-Process "http://localhost:$port"
python -m http.server $port
