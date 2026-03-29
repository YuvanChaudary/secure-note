@echo off
REM SecureNote Windows Startup Script

echo ========================================
echo SecureNote - Full Stack Setup (Windows)
echo ========================================

REM Check if Docker is available
docker --version >nul 2>&1
if errorlevel 1 (
    echo Docker not found. Setting up manually...
    
    REM Backend setup
    echo.
    echo Setting up backend...
    cd backend
    python -m venv venv
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
    
    echo Initializing database...
    python -c "from database.db import init_db; init_db()"
    
    cd ..
    
    REM Frontend setup
    echo.
    echo Setting up frontend...
    cd frontend
    call npm install
    cd ..
    
    echo.
    echo Setup complete!
    echo Start backend: cd backend ^&^& uvicorn app.main:app --reload
    echo Start frontend: cd frontend ^&^& npm run dev
) else (
    echo Docker found. Starting with docker-compose...
    docker-compose up --build
)

pause
