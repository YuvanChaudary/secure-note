@echo off
REM SecureNote Complete Setup Script for Windows
REM This script sets up the entire project for local development

echo.
echo ╔════════════════════════════════════════════════════════════════╗
echo ║         SecureNote - Complete Local Setup (Windows)           ║
echo ╚════════════════════════════════════════════════════════════════╝
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ ERROR: Python is not installed or not in PATH
    echo Please install Python 3.9+ from https://www.python.org/
    pause
    exit /b 1
)

echo ✅ Python detected: 
python --version

REM Check if Node is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detected:
node --version

echo.
echo ════════════════════════════════════════════════════════════════
echo STEP 1: Setting up Backend (Python/FastAPI)
echo ════════════════════════════════════════════════════════════════
echo.

if exist venv (
    echo ℹ️  Virtual environment already exists
) else (
    echo📦 Creating Python virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo ❌ Failed to create virtual environment
        pause
        exit /b 1
    )
    echo ✅ Virtual environment created
)

echo.
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat
if errorlevel 1 (
    echo ❌ Failed to activate virtual environment
    pause
    exit /b 1
)
echo ✅ Virtual environment activated

echo.
echo 📚 Installing Python dependencies...
pip install --upgrade pip setuptools wheel >nul 2>&1
pip install -r backend\requirements.txt
if errorlevel 1 (
    echo ❌ Failed to install Python dependencies
    pause
    exit /b 1
)
echo ✅ Python dependencies installed

echo.
echo ════════════════════════════════════════════════════════════════
echo STEP 2: Setting up Frontend (React/Tailwind)
echo ════════════════════════════════════════════════════════════════
echo.

cd frontend
if errorlevel 1 (
    echo ❌ Failed to navigate to frontend directory
    pause
    exit /b 1
)

echo 📚 Installing Node.js dependencies...
echo This may take a few minutes...
call npm install
if errorlevel 1 (
    echo ❌ Failed to install Node dependencies
    pause
    exit /b 1
)
echo ✅ Node.js dependencies installed

echo.
echo 🎨 Verifying Tailwind CSS configuration...
if not exist "tailwind.config.js" (
    echo ❌ tailwind.config.js not found
    cd ..
    pause
    exit /b 1
)
echo ✅ Tailwind CSS configured

cd ..

echo.
echo ════════════════════════════════════════════════════════════════
echo STEP 3: Database Setup
echo ════════════════════════════════════════════════════════════════
echo.

echo ℹ️ Using SQLite for local development (auto-created)
echo 📁 Database file will be created at: securenote.db
echo.

echo.
echo ════════════════════════════════════════════════════════════════
echo STEP 4: Environment Configuration
echo ════════════════════════════════════════════════════════════════
echo.

if exist ".env" (
    echo ✅ .env file exists
    echo 📝 Environment variables configured
) else (
    echo ⚠️  .env file not found
    echo 📝 Please copy .env.example to .env and configure
)

echo.
echo ════════════════════════════════════════════════════════════════
echo ✅ SETUP COMPLETE!
echo ════════════════════════════════════════════════════════════════
echo.
echo 📋 NEXT STEPS:
echo.
echo 1️⃣  Terminal 1 - Start Backend:
echo    venv\Scripts\activate && cd backend && uvicorn app.main:app --reload
echo.
echo 2️⃣  Terminal 2 - Start Frontend:
echo    cd frontend && npm run dev
echo.
echo 3️⃣  Access the App:
echo    Frontend: http://localhost:3000
echo    Backend:  http://localhost:8000
echo    API Docs: http://localhost:8000/docs
echo.
echo 4️⃣  Health Check (after backend starts):
echo    curl http://localhost:8000/health
echo.
echo 📝 Documentation:
echo    - README.md           (Project overview)
echo    - QUICKSTART.md       (Quick reference)
echo    - DEPLOYMENT.md       (Deployment guide)
echo    - TESTING.md          (Test scenarios)
echo.
pause
