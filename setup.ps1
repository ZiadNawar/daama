# One-command local setup for Windows: creates .env if missing, then starts Daama.
# Usage: .\setup.ps1            (create .env if needed, build + start)
#        .\setup.ps1 --env-only (only create .env if needed)
param([string]$Mode = "")

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function New-Password([int]$Length) {
    $chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!#%+-.:="
    $bytes = New-Object byte[] $Length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
}

if (Test-Path .env) {
    Write-Host ".env already exists - keeping it."
} else {
    $staffUser = "admin"
    $staffPassword = New-Password 20
    $dbPassword = New-Password 24
    $dbAdminPassword = New-Password 24
    @(
        "DAAMA_PORT=8080",
        "DAAMA_STAFF_USER=$staffUser",
        "DAAMA_STAFF_PASSWORD='$staffPassword'",
        "DAAMA_DB_PASSWORD='$dbPassword'",
        "DAAMA_DB_ADMIN_PASSWORD='$dbAdminPassword'"
    ) | Set-Content .env -Encoding ascii
    Write-Host "Created .env with generated passwords."
    Write-Host "Staff login:  $staffUser / $staffPassword"
    Write-Host "Keep .env private - it contains your login and database passwords."
}

if ($Mode -eq "--env-only") { exit 0 }

docker compose up --build -d --wait
Write-Host ""
Write-Host "Daama is running at http://localhost:8080"
Write-Host "Sign in with the staff credentials from .env"
