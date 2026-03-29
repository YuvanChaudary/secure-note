@echo off

REM Quick start script for SecureNote backend in development mode (Windows)

echo Starting SecureNote Backend...
echo.
echo Backend will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo Health check: http://localhost:8000/health
echo.

cd backend

REM Create venv if it doesn't exist
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate venv
call venv\Scripts\activate.bat

REM Install dependencies
echo Installing dependencies...
pip install -q -r requirements.txt

REM Initialize database
echo Initializing database...
python -c "from database.db import init_db; init_db()"

REM Start server
echo.
echo Starting FastAPI server...
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
