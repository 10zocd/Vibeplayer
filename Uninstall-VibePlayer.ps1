# Removes the Vibe Player custom app from Spicetify.
if (-not (Get-Command spicetify -ErrorAction SilentlyContinue)) { Write-Host 'Spicetify not found.'; exit 1 }
$cfg = Join-Path $env:APPDATA "spicetify"
& spicetify config custom_apps vibe-player-
& spicetify apply
$dest = Join-Path $cfg 'CustomApps\vibe-player'
if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
Write-Host 'Vibe Player removed.' -ForegroundColor Green
