#!/bin/bash

# SecureNote Complete Setup Script for Linux/Mac
# This script sets up the entire project for local development

cat << 'EOF'

╔════════════════════════════════════════════════════════════════╗
║      SecureNote - Complete Local Setup (Linux/Mac)           ║
╚════════════════════════════════════════════════════════════════╝

EOF

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ ERROR: Python 3 is not installed"
    echo "Please install Python 3.9+ using:"
    echo "  macOS: brew install python3"
    echo "  Linux: sudo apt-get install python3 python3-venv"
    exit 1
fi

echo "✅ Python detected:"
python3 --version

# Check if Node is installed
if ! command -v node &> /dev/null; then
    echo "❌ ERROR: Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js detected:"
node --version

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "STEP 1: Setting up Backend (Python/FastAPI)"
echo "════════════════════════════════════════════════════════════════"
echo ""

if [ -d "venv" ]; then
    echo "ℹ️  Virtual environment already exists"
else
    echo "📦 Creating Python virtual environment..."
    python3 -m venv venv
    if [ $? -ne 0 ]; then
        echo "❌ Failed to create virtual environment"
        exit 1
    fi
    echo "✅ Virtual environment created"
fi

echo ""
echo "🔧 Activating virtual environment..."
source venv/bin/activate
if [ $? -ne 0 ]; then
    echo "❌ Failed to activate virtual environment"
    exit 1
fi
echo "✅ Virtual environment activated"

echo ""
echo "📚 Installing Python dependencies..."
pip install --upgrade pip setuptools wheel > /dev/null 2>&1
pip install -r backend/requirements.txt
if [ $? -ne 0 ]; then
    echo "❌ Failed to install Python dependencies"
    exit 1
fi
echo "✅ Python dependencies installed"

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "STEP 2: Setting up Frontend (React/Tailwind)"
echo "════════════════════════════════════════════════════════════════"
echo ""

cd frontend
if [ $? -ne 0 ]; then
    echo "❌ Failed to navigate to frontend directory"
    exit 1
fi

echo "📚 Installing Node.js dependencies..."
echo "This may take a few minutes..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ Failed to install Node dependencies"
    exit 1
fi
echo "✅ Node.js dependencies installed"

echo ""
echo "🎨 Verifying Tailwind CSS configuration..."
if [ ! -f "tailwind.config.js" ]; then
    echo "❌ tailwind.config.js not found"
    cd ..
    exit 1
fi
echo "✅ Tailwind CSS configured"

cd ..

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "STEP 3: Database Setup"
echo "════════════════════════════════════════════════════════════════"
echo ""

echo "ℹ️ Using SQLite for local development (auto-created)"
echo "📁 Database file will be created at: securenote.db"
echo ""

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "STEP 4: Environment Configuration"
echo "════════════════════════════════════════════════════════════════"
echo ""

if [ -f ".env" ]; then
    echo "✅ .env file exists"
    echo "📝 Environment variables configured"
else
    echo "⚠️  .env file not found"
    echo "📝 Please copy .env.example to .env and configure"
fi

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "✅ SETUP COMPLETE!"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "📋 NEXT STEPS:"
echo ""
echo "1️⃣  Terminal 1 - Start Backend:"
echo "   source venv/bin/activate && cd backend && uvicorn app.main:app --reload"
echo ""
echo "2️⃣  Terminal 2 - Start Frontend:"
echo "   cd frontend && npm run dev"
echo ""
echo "3️⃣  Access the App:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "4️⃣  Health Check (after backend starts):"
echo "   curl http://localhost:8000/health"
echo ""
echo "📝 Documentation:"
echo "   - README.md           (Project overview)"
echo "   - QUICKSTART.md       (Quick reference)"
echo "   - DEPLOYMENT.md       (Deployment guide)"
echo "   - TESTING.md          (Test scenarios)"
echo ""
