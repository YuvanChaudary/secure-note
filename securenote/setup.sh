#!/bin/bash

# SecureNote Startup Script

echo "========================================"
echo "SecureNote - Full Stack Setup"
echo "========================================"

# Check if Docker is available
if ! command -v docker &> /dev/null; then
    echo "Docker not found. Installing manually..."
    
    # Backend setup
    echo ""
    echo "Setting up backend..."
    cd backend
    python -m venv venv
    source venv/bin/activate 2>/dev/null || . venv/Scripts/activate
    pip install -r requirements.txt
    
    echo "Initializing database..."
    python -c "from database.db import init_db; init_db()"
    
    cd ..
    
    # Frontend setup
    echo ""
    echo "Setting up frontend..."
    cd frontend
    npm install
    cd ..
    
    echo ""
    echo "Setup complete!"
    echo "Start backend: cd backend && uvicorn app.main:app --reload"
    echo "Start frontend: cd frontend && npm run dev"
else
    echo "Docker found. Starting with docker-compose..."
    docker-compose up --build
fi
