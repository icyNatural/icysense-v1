$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot\..

git add .
git commit -m "update"
git push origin main
