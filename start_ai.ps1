$backendEnv = Join-Path $PSScriptRoot "laravel-backend\.env"
$tokenLine = Get-Content $backendEnv | Where-Object { $_ -match '^AI_SERVICE_TOKEN=' } | Select-Object -First 1

if (-not $tokenLine -or $tokenLine -notmatch '^AI_SERVICE_TOKEN=(.+)$') {
    Write-Error "AI_SERVICE_TOKEN is missing in Laravel .env"
    exit 1
}

$env:AI_SERVICE_TOKEN = $Matches[1].Trim().Trim('"').Trim("'")

Set-Location $PSScriptRoot
python -m uvicorn ai_service.app:app --host 127.0.0.1 --port 8001
