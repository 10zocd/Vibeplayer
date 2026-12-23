# Installs the Vibe Player custom app into Spicetify and applies it.
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$src  = Join-Path $here 'vibe-player'

if (-not (Test-Path (Join-Path $src 'index.js'))) {
    Write-Host "Could not find the 'vibe-player' folder next to this script. Extract the whole zip first." -ForegroundColor Red
    exit 1
}
if (-not (Get-Command spicetify -ErrorAction SilentlyContinue)) {
    Write-Host 'Spicetify was not found on this PC.' -ForegroundColor Yellow
    Write-Host 'Install it first (https://spicetify.app/docs/getting-started), open a NEW terminal, then run this again.'
    exit 1
}

# Default Windows location of Spicetify's data (does not open any windows)
$dest = Join-Path $env:APPDATA 'spicetify\CustomApps\vibe-player'
Write-Host "Copying Vibe Player to: $dest"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Path (Join-Path $src '*') -Destination $dest -Recurse -Force
if (-not (Test-Path (Join-Path $dest 'index.js'))) { Write-Host 'Copy failed.' -ForegroundColor Red; exit 1 }
Write-Host 'Files copied.' -ForegroundColor Green

Write-Host 'Enabling the app...'
& spicetify config custom_apps vibe-player
Write-Host 'Applying (Spotify will restart)...'
& spicetify apply
if ($LASTEXITCODE -ne 0) {
    Write-Host ''
    Write-Host 'spicetify apply reported a problem. If it mentions a missing backup, run this once and then run the installer again:' -ForegroundColor Yellow
    Write-Host '    spicetify backup apply'
    exit 1
}
Write-Host ''
Write-Host 'Done. In Spotify, click "Vibe Player" in the left sidebar.' -ForegroundColor Green
