@echo off

REM Quick start script for SecureNote frontend in development mode (Windows)

echo Starting SecureNote Frontend...
echo.
echo Frontend will be available at: http://localhost:3000
echo.

cd frontend

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
)

echo.
echo Starting Vite dev server...
npm run dev
