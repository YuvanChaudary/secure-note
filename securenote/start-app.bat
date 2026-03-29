@echo off
REM SecureNote - Start Backend and Frontend with Auto Browser Open
REM This script starts all services and automatically opens the website

echo.
echo ====================================
echo     SecureNote - Starting App
echo ====================================
echo.

REM Change to the project directory
cd /d "e:\hire 4 thon\securenote"

REM Start Docker Compose services
echo Starting backend and frontend services...
docker compose up --build -d

REM Give services time to start and become healthy
echo.
echo Waiting for services to start (30 seconds)...
timeout /t 30 /nobreak

REM Check if backend is responding
echo.
echo Checking backend health...
:check_backend
for /f "tokens=*" %%A in ('powershell -Command "try { $response = Invoke-WebRequest -Uri http://localhost:8000/health -ErrorAction Stop; if ($response.StatusCode -eq 200) { Write-Host 'ok' } } catch { Write-Host 'not_ready' }" 2^>nul') do set backend_status=%%A

if "%backend_status%"=="ok" (
    echo ✓ Backend is ready!
) else (
    echo Waiting for backend...
    timeout /t 5 /nobreak
    goto check_backend
)

REM Open the website in default browser
echo.
echo Opening SecureNote in your browser...
timeout /t 2 /nobreak
start http://localhost:3000

echo.
echo ====================================
echo ✓ App is ready!
echo ✓ Browser opening to http://localhost:3000
echo.
echo Press Ctrl+C in this window to stop services
echo ====================================
echo.

REM Keep the window open
pause
