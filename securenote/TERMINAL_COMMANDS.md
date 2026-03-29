# SecureNote - Terminal Commands Reference

## Windows Setup

```bash
# 1. Download & Extract Project
cd e:\hire\ 4\ thon\securenote

# 2. Create Python Virtual Environment
python -m venv venv

# 3. Activate Virtual Environment
venv\Scripts\activate

# 4. Install Backend Dependencies
pip install --upgrade pip setuptools wheel
pip install -r backend\requirements.txt

# 5. Install Frontend Dependencies
cd frontend
npm install
cd ..

# 6. Verify .env File
type .env
# Should show all required environment variables
```

## Mac/Linux Setup

```bash
# 1. Navigate to Project
cd e:/hire\ 4\ thon/securenote

# 2. Create Python Virtual Environment
python3 -m venv venv

# 3. Activate Virtual Environment
source venv/bin/activate

# 4. Install Backend Dependencies
pip install --upgrade pip setuptools wheel
pip install -r backend/requirements.txt

# 5. Install Frontend Dependencies
cd frontend
npm install
cd ..

# 6. Verify .env File
cat .env
# Should show all required environment variables
```

---

## Running the Application

### Terminal 1: Backend Server

```bash
# Windows
venv\Scripts\activate
cd backend
uvicorn app.main:app --reload

# Mac/Linux
source venv/bin/activate
cd backend
uvicorn app.main:app --reload
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

### Terminal 2: Frontend Server

```bash
cd frontend
npm run dev
```

**Expected output:**
```
VITE v5.0.0  ready in XXX ms
➜  Local:   http://localhost:3000/
```

---

## Health Checks

### Check Backend Health

```bash
# Using curl
curl http://localhost:8000/health

# Using PowerShell
Invoke-WebRequest http://localhost:8000/health

# Expected response
{"status":"ok","service":"SecureNote"}
```

### Check Frontend Access

```bash
# Browser
http://localhost:3000

# Or using curl
curl http://localhost:3000
```

### Check API Documentation

```bash
# Browser - Swagger UI
http://localhost:8000/docs

# Browser - ReDoc
http://localhost:8000/redoc
```

---

## API Testing

### Test Registration

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d {
    "username": "testuser",
    "email": "test@example.com",
    "password": "SecurePass123!"
  }
```

### Test Login

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d {
    "username": "testuser",
    "password": "SecurePass123!"
  }
```

### Create Encrypted Note

```bash
curl -X POST http://localhost:8000/api/v1/notes/save \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -d {
    "title": "Test Note",
    "ciphertext": "<ENCRYPTED_CONTENT>"
  }
```

---

## Database Inspection

### SQLite Queries

```bash
# Open SQLite shell
sqlite3 securenote.db

# In SQLite shell:
.tables
.schema users
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM notes;
SELECT * FROM users;
.exit
```

### View Database File

```bash
# Windows
dir securenote.db
ls -la securenote.db (Mac/Linux)

# Check file size
fsutil file querysilentname securenote.db (Windows)
ls -lh securenote.db (Mac/Linux)
```

---

## Dependency Verification

### Check Python Packages

```bash
# List all installed packages
pip list

# Verify specific packages
pip show fastapi
pip show uvicorn
pip show cryptography
pip show websockets
```

### Check Node Packages

```bash
# List top-level packages
npm list --depth=0

# Verify specific packages
npm list react
npm list react-router-dom
npm list tailwindcss
npm list vite
```

---

## Stopping Services

### Stop Backend

```bash
# Press Ctrl+C in backend terminal
Ctrl+C
```

### Stop Frontend

```bash
# Press Ctrl+C in frontend terminal
Ctrl+C
```

### Deactivate Virtual Environment

```bash
deactivate
```

---

## Cleaning & Resetting

### Clean Node Modules

```bash
cd frontend
rm -rf node_modules package-lock.json (Mac/Linux)
del /s node_modules package-lock.json (Windows)
npm install
cd ..
```

### Clean Python Environment

```bash
# Remove virtual environment
rmdir /s venv (Windows)
rm -rf venv (Mac/Linux)

# Create new one
python -m venv venv
venv\Scripts\activate (Windows)
source venv/bin/activate (Mac/Linux)
pip install -r backend/requirements.txt
```

### Reset Database

```bash
# Remove SQLite file
del securenote.db (Windows)
rm securenote.db (Mac/Linux)

# Backend will auto-create on next start
```

### Clear Frontend Cache

```bash
cd frontend
rm -rf .vite dist (Mac/Linux)
del /s .vite dist (Windows)
npm run dev
```

---

## Troubleshooting Commands

### Check Port Availability

```bash
# Windows - Check if port 8000 is in use
netstat -ano | findstr :8000

# Mac/Linux
lsof -i :8000
lsof -i :3000
```

### Kill Process on Port

```bash
# Windows - Kill by PID
taskkill /PID <PID> /F

# Mac/Linux
kill -9 <PID>
```

### Check Python Version

```bash
python --version
python3 --version
```

### Check Node Version

```bash
node --version
npm --version
npx --version
```

### View Backend Logs

```bash
# Logs appear in backend terminal
# Look for ERROR or WARNING messages
# Full stack traces shown on exceptions
```

### View Frontend Logs

```bash
# Browser console logs
# Press F12 in browser
# Check Console tab for errors
# Check Network tab for API calls
```

---

## Development Workflow

### Automatic Backend Reload

```bash
# Backend auto-reloads on file changes
# Edit backend/app/main.py
# Save file
# Check terminal for reload notification
```

### Frontend Hot Module Replacement

```bash
# Frontend auto-reloads on file changes
# Edit frontend/src/App.jsx
# Save file
# Changes appear in browser instantly
```

### Environment Changes

```bash
# After changing .env:
# Stop both servers (Ctrl+C)
# Restart both servers
# Changes take effect
```

---

## Build & Deployment

### Build Frontend for Production

```bash
cd frontend
npm run build
# Creates dist/ folder with optimized build
```

### Preview Production Build

```bash
cd frontend
npm run preview
# Serves dist/ locally before deployment
```

### Docker Build

```bash
# Build both frontend and backend
docker-compose build

# Start services
docker-compose up

# Stop services
docker-compose down
```

---

## Quick Checklist

- [ ] Python 3.9+ installed
- [ ] Node.js 16+ installed
- [ ] Virtual environment created: `venv`
- [ ] Backend dependencies installed: `pip list` shows 20+ packages
- [ ] Frontend dependencies installed: `npm list` shows 10+ packages
- [ ] .env file exists with required variables
- [ ] Backend starts: `http://localhost:8000/health` responds
- [ ] Frontend starts: `http://localhost:3000` loads
- [ ] API docs available: `http://localhost:8000/docs`
- [ ] Database file created: `securenote.db` exists

---

## Estimated Timing

| Step | Windows | Mac/Linux |
|------|---------|----------|
| Python setup | 2 min | 2 min |
| Backend deps | 3 min | 3 min |
| Frontend deps | 5 min | 5 min |
| Database init | 0 min | 0 min |
| verify all | 2 min | 2 min |
| **Total** | **12 min** | **12 min** |

---

**Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Ready to Use
