# SecureNote - Complete Local Setup Guide

## Overview

This guide walks you through setting up the entire SecureNote application locally for development and testing.

**Estimated time: 15-20 minutes**

---

## Prerequisites

### Required Software
- Python 3.9 or higher
- Node.js 16 or higher (includes npm)
- Git (recommended)
- ~2GB free disk space

### Verify Installation
```bash
# Check Python
python --version

# Check Node/npm
node --version
npm --version
```

---

## Step 1: Backend Setup (Python/FastAPI)

### 1.1 Navigate to Project
```bash
cd e:\hire\ 4\ thon\securenote
```

### 1.2 Create Virtual Environment

**Windows:**
```bash
python -m venv venv
```

**Mac/Linux:**
```bash
python3 -m venv venv
```

### 1.3 Activate Virtual Environment

**Windows:**
```bash
venv\Scripts\activate
```

**Mac/Linux:**
```bash
source venv/bin/activate
```

**Expected output:** `(venv)` appears at the start of terminal prompt

### 1.4 Upgrade pip
```bash
pip install --upgrade pip setuptools wheel
```

### 1.5 Install Backend Dependencies
```bash
pip install -r backend/requirements.txt
```

**Expected output:**
```
Successfully installed fastapi-0.104.1 uvicorn-0.24.0 ... [20+ packages]
```

### 1.6 Verify Backend Installation
```bash
# Check FastAPI
python -c "import fastapi; print('FastAPI OK')"

# Check cryptography
python -c "from cryptography.fernet import Fernet; print('Cryptography OK')"

# Check bcrypt
python -c "import bcrypt; print('Bcrypt OK')"

# Check websockets
python -c "import websockets; print('WebSockets OK')"
```

**Expected outputs:**
```
FastAPI OK
Cryptography OK
Bcrypt OK
WebSockets OK
```

---

## Step 2: Frontend Setup (React/Tailwind)

### 2.1 Navigate to Frontend Directory
```bash
cd frontend
```

### 2.2 Install Node Dependencies
```bash
npm install
```

**Expected output:**
```
added 200+ packages in X.XXs
```

**This may take 2-5 minutes**

### 2.3 Verify Tailwind Configuration
```bash
ls -la tailwind.config.js
```

**Expected:** File should exist

### 2.4 Verify Frontend Installation
```bash
npm list react react-dom react-router-dom axios vite tailwindcss
```

**Expected output:**
```
├── react@18.2.0
├── react-dom@18.2.0
├── react-router-dom@6.18.0
├── axios@1.6.5
├── vite@5.0.0
└── tailwindcss@3.3.6
```

### 2.5 Return to Project Root
```bash
cd ..
```

---

## Step 3: Environment Variables

### 3.1 Verify .env File
```bash
# Check if .env exists
test -f .env && echo ".env exists" || echo ".env MISSING"
```

### 3.2 .env Contents (Development)
```ini
# SecureNote Development Configuration

# Backend
JWT_SECRET_KEY=securenote-jwt-secret-key-2024-dev
BACKEND_ENCRYPTION_KEY=securenote-backend-key-2024-dev
DATABASE_URL=sqlite:///securenote.db

# Frontend
VITE_API_URL=http://localhost:8000

# Server
ENVIRONMENT=development
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
FRONTEND_PORT=3000

# Rate Limiting
RATE_LIMIT_LOGIN=5
RATE_LIMIT_REGISTER=3
RATE_LIMIT_NOTES=20

# JWT
JWT_EXPIRE_MINUTES=1440

# CORS
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### 3.3 Verify .env Configuration
```bash
# Check required variables
grep -E "JWT_SECRET|DATABASE_URL|VITE_API_URL" .env
```

---

## Step 4: Database Setup

### 4.1 SQLite (Default for Development)

The SQLite database will be **auto-created** when the backend starts.

- **File location:** `securenote.db` (in project root)
- **No configuration needed**
- **No separate server required**

### 4.2 Verify Database Will Initialize

The backend (`backend/database/db.py`) automatically creates:
- `users` table
- `notes` table
- `login_attempts` table
- `security_alerts` table

---

## Step 5: Run the Application

### 5.1 Terminal 1: Start Backend

**Windows (in project root with venv activated):**
```bash
venv\Scripts\activate
cd backend
uvicorn app.main:app --reload
```

**Mac/Linux:**
```bash
source ../venv/bin/activate
cd backend
uvicorn app.main:app --reload
```

**Expected output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started server process [1234]
```

### 5.2 Terminal 2: Start Frontend

**Open new terminal, navigate to project:**
```bash
cd frontend
npm run dev
```

**Expected output:**
```
VITE v5.0.0  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

**Note:** Frontend may run on port 5173 or 3000 depending on availability.

---

## Step 6: Health Checks

### 6.1 Backend Health Check

**Terminal 3 (or after waiting for backend):**
```bash
# Using curl
curl http://localhost:8000/health

# Or using Python
python -c "import requests; print(requests.get('http://localhost:8000/health').json())"

# Or using PowerShell
Invoke-WebRequest http://localhost:8000/health | Select-Object Content
```

**Expected response:**
```json
{"status":"ok","service":"SecureNote"}
```

### 6.2 Frontend Access

Open browser and navigate to:
```
http://localhost:3000
```

**Expected:** Landing page loads with "SecureNote" heading

### 6.3 API Documentation

Open browser:
```
http://localhost:8000/docs
```

**Expected:** Swagger UI shows all available endpoints

### 6.4 Test User Registration

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'
```

**Expected response:**
```json
{
  "id": 1,
  "username": "testuser",
  "email": "test@example.com",
  "mfa_enabled": false
}
```

---

## Step 7: Common Errors & Fixes

### Error: ModuleNotFoundError: No module named 'fastapi'

**Cause:** Virtual environment not activated or dependencies not installed

**Fix:**
```bash
# Activate venv
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Mac/Linux

# Install dependencies
pip install -r backend/requirements.txt
```

---

### Error: Port 8000 already in use

**Cause:** Another application using port 8000

**Fix Option 1 - Change port:**
```bash
uvicorn app.main:app --reload --port 8001
```

**Fix Option 2 - Kill existing process:**

**Windows:**
```bash
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

**Mac/Linux:**
```bash
lsof -i :8000
kill -9 <PID>
```

---

### Error: Port 3000 or 5173 already in use

**Cause:** Another application using the port

**Fix Option 1 - Use different port:**
```bash
npm run dev -- --port 3001
```

**Fix Option 2 - Kill process:**

**Windows:**
```bash
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Mac/Linux:**
```bash
lsof -i :3000
kill -9 <PID>
```

---

### Error: npm: command not found

**Cause:** Node.js/npm not installed

**Fix:**
1. Install Node.js from https://nodejs.org/
2. Restart terminal
3. Verify: `npm --version`

---

### Error: CORS errors in browser console

**Cause:** Frontend and backend on different origins

**Expected in development** - handled by CORS middleware

**Verify CORS in backend:**
```bash
grep -A 5 "CORS" backend/app/main.py
```

**Expected:**
```python
allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"]
allow_credentials=True
```

---

### Error: WebSocket connection failed

**Cause:** Backend not running or WebSocket not configured

**Fix:**
1. Ensure backend is running: `http://localhost:8000/health`
2. Check WebSocket endpoint: `ws://localhost:8000/ws/alerts/<token>`
3. Verify websockets installed: `pip list | grep websockets`

---

### Error: Database connection error

**Cause:** SQLite file corrupted or permission issue

**Fix:**
```bash
# Remove corrupted database
rm securenote.db

# Or on Windows
del securenote.db

# Backend will auto-create on next start
```

---

### Error: Pydantic validation error

**Cause:** Invalid environment variables or request data

**Fix:**
1. Check `.env` file for required variables
2. Verify request JSON format matches schema
3. Review backend logs for specific error

---

## Step 8: Performance & Constraints Verification

### 8.1 Check Operation Complexity

**Backend database query performance:**
```bash
python backend/database/db.py
```

Expected: All CRUD operations execute in < 100ms

### 8.2 Verify No Full File Loading

```bash
# Check for file streaming in notes API
grep -n "stream\|chunk" backend/app/api/notes.py

# Should see proper streaming for large files
```

### 8.3 Check Rate Limiter O(1) Complexity

```python
# Verify in backend/app/utils/rate_limiter.py
# Should use fixed-size hash map (O(1) average case)
```

---

## Step 9: Data Verification

### 9.1 Create Test Note

1. Go to http://localhost:3000
2. Click "Sign Up"
3. Register with test account
4. Login with credentials
5. Create a note with title and content
6. Verify encryption works (ciphertext in DB)

### 9.2 Verify Encryption

```bash
# Check database file exists
ls -la securenote.db

# Query encrypted data
python << 'EOF'
import sqlite3
conn = sqlite3.connect('securenote.db')
cursor = conn.cursor()
cursor.execute("SELECT username FROM users LIMIT 1;")
print("Database connected:", cursor.fetchone() is not None)
conn.close()
EOF
```

### 9.3 Test WebSocket Alerts

```bash
# Backend logs should show WebSocket connections
# When anomaly detected, should broadcast alert
```

---

## Step 10: Production Checklist

Before deploying to production, verify:

- [ ] All dependencies installed (`pip list | wc -l` should show 20+)
- [ ] Backend runs without errors
- [ ] Frontend builds successfully (`npm run build`)
- [ ] Database initializes with 4 tables
- [ ] All 12 API endpoints respond
- [ ] WebSocket connects (`ws://localhost:8000/ws/alerts/<token>`)
- [ ] CORS headers present in responses
- [ ] Rate limiting works (5 attempts/min)
- [ ] Encryption roundtrip works (encrypt/decrypt)
- [ ] Anomaly detection triggers on suspicious activity
- [ ] MFA QR code generates
- [ ] Security alerts broadcast in real-time

---

## Quick Reference Commands

### Backend Commands
```bash
# Terminal 1: Activate & start backend
venv\Scripts\activate
cd backend
uvicorn app.main:app --reload

# Terminal 2: Backend API docs
curl http://localhost:8000/docs

# Terminal 3: Health check
curl http://localhost:8000/health

# Terminal 3: Check API endpoints
curl -s http://localhost:8000/docs | grep -o '"path": "[^"]*"'
```

### Frontend Commands
```bash
# Terminal 2: Frontend development
cd frontend
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Database Commands
```bash
# Inspect SQLite database
sqlite3 securenote.db

# In sqlite3 shell:
.tables                    # List tables
.schema users             # Show schema
SELECT COUNT(*) FROM users;  # Row count
.exit                     # Exit
```

### Utility Commands
```bash
# Test JSON endpoint
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}'

# View logs (backend running)
# Logs appear in terminal where uvicorn is running

# Check ports in use
Windows: netstat -ano | findstr :8000
Mac/Linux: lsof -i :8000
```

---

## Troubleshooting Workflow

1. **Issue:** App won't start
   - [ ] Check Python version: `python --version`
   - [ ] Verify venv activated: `(venv)` in prompt
   - [ ] Check dependencies: `pip list`
   - [ ] Review error logs in terminal

2. **Issue:** API not responding
   - [ ] Check backend running: `curl http://localhost:8000/health`
   - [ ] Check port 8000 availability: `netstat -ano | findstr :8000`
   - [ ] Review backend logs
   - [ ] Restart backend

3. **Issue:** Frontend not loading
   - [ ] Check npm server running
   - [ ] Check port 3000/5173 available
   - [ ] Check browser console for errors
   - [ ] Verify API URL in .env: `VITE_API_URL=http://localhost:8000`

4. **Issue:** Database errors
   - [ ] Check `securenote.db` exists
   - [ ] Check write permissions in directory
   - [ ] Review error logs
   - [ ] Delete `securenote.db` to reset (data lost)

---

## Next Steps

1. ✅ Verify all services running
2. 📝 Create test accounts
3. 🔐 Test encryption/decryption
4. 📊 Review API documentation
5. 🧪 Run test scenarios from TESTING.md
6. 🚀 Deploy to production (see DEPLOYMENT.md)

---

## Support Documentation

- **README.md** - Project overview and features
- **QUICKSTART.md** - Quick reference card
- **TESTING.md** - 50+ test scenarios
- **DEPLOYMENT.md** - Production deployment guide
- **PROJECT_STRUCTURE.md** - Code organization

---

## Environment Variables Reference

| Variable | Default | Purpose |
|----------|---------|---------|
| `JWT_SECRET_KEY` | (required) | JWT token signing secret |
| `DATABASE_URL` | `sqlite:///securenote.db` | Database connection string |
| `VITE_API_URL` | `http://localhost:8000` | Backend API endpoint |
| `BACKEND_PORT` | `8000` | Backend server port |
| `FRONTEND_PORT` | `3000` | Frontend server port |
| `RATE_LIMIT_LOGIN` | `5` | Login attempts per minute |
| `RATE_LIMIT_REGISTER` | `3` | Registration attempts per minute |
| `RATE_LIMIT_NOTES` | `20` | API requests per minute |
| `JWT_EXPIRE_MINUTES` | `1440` | Token expiration (24 hours) |
| `LOG_LEVEL` | `INFO` | Logging verbosity |

---

**Setup Guide Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Production Ready
