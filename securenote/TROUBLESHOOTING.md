# SecureNote - Error Troubleshooting Guide

## Quick Diagnosis Matrix

| Symptom | Likely Cause | Solution |
|---------|--------------|----------|
| "ModuleNotFoundError" | Venv not activated | Activate: `venv\Scripts\activate` |
| "Port 8000 already in use" | Another service on port | Change port or kill process |
| "npm: command not found" | Node.js not installed | Install Node.js from nodejs.org |
| "ConnectionRefusedError" | Backend not running | Start backend: `uvicorn app.main:app` |
| "CORS error in browser" | Frontend/Backend on different origins | Verify CORS in backend config |
| "WebSocket connection failed" | Backend WebSocket not available | Check WebSocket endpoint available |
| "Database locked" | SQLite concurrent access | Close connections, restart |
| "Blank page on frontend" | API endpoint not responding | Check backend running at :8000 |

---

## Backend Errors

### Error: ModuleNotFoundError: No module named 'fastapi'

**Symptom:**
```
Traceback (most recent call last):
  File "app/main.py", line 1, in <module>
    import fastapi
ModuleNotFoundError: No module named 'fastapi'
```

**Root Causes:**
1. Virtual environment not activated
2. Dependencies not installed
3. Wrong Python interpreter

**Solutions:**

**Fix 1: Activate Virtual Environment**
```bash
# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

# Verify activation
echo %VIRTUAL_ENV%  # Windows - should show path
echo $VIRTUAL_ENV   # Mac/Linux - should show path
```

**Fix 2: Install Dependencies**
```bash
pip install --upgrade pip setuptools wheel
pip install -r backend/requirements.txt
```

**Fix 3: Verify Python Executable**
```bash
# Windows
where python
python -m pip list

# Mac/Linux
which python3
python3 -m pip list
```

---

### Error: Port 8000 already in use

**Symptom:**
```
OSError: [Errno 48] Address already in use
# or
OSError: [Errno 98] Address already in use
```

**Root Causes:**
1. Backend already running in another terminal
2. Another application using port 8000
3. Previous process not fully closed

**Solutions:**

**Fix 1: Use Different Port**
```bash
uvicorn app.main:app --reload --port 8001
```

**Fix 2: Find and Kill Process**

**Windows:**
```bash
# Find process on port 8000
netstat -ano | findstr :8000

# Kill by PID
taskkill /PID <PID> /F

# Example: taskkill /PID 12345 /F
```

**Mac/Linux:**
```bash
# Find process on port 8000
lsof -i :8000

# Kill by PID
kill -9 <PID>

# Example: kill -9 12345
```

**Fix 3: Check All Running Processes**

**Windows:**
```bash
# List all ports in use
netstat -tulpn | grep 8000

# Or use PowerShell
Get-NetTCPConnection -LocalPort 8000
```

**Mac/Linux:**
```bash
netstat -tulpn 2>/dev/null | grep 8000
```

---

### Error: Cannot import cryptography

**Symptom:**
```
ModuleNotFoundError: No module named 'cryptography'
# or
ImportError: cannot import name 'CipherSuite'
```

**Root Causes:**
1. cryptography not installed
2. Incompatible version
3. Build dependencies missing

**Solutions:**

**Fix 1: Install cryptography**
```bash
pip install cryptography==41.0.7
```

**Fix 2: Upgrade cryptography**
```bash
pip install --upgrade cryptography
```

**Fix 3: Install Build Tools (if compilation fails)**

**Windows:**
```bash
# Install Visual C++ Build Tools from:
# https://visualstudio.microsoft.com/visual-cpp-build-tools/

# Or install pre-built wheel
pip install --only-binary :all: cryptography
```

**Mac/Linux:**
```bash
# Ubuntu/Debian
sudo apt-get install build-essential libssl-dev

# macOS
brew install openssl
```

---

### Error: EventLoop RuntimeError

**Symptom:**
```
RuntimeError: asyncio.run() cannot be called from a running event loop
# or
RuntimeError: There is no current event loop
```

**Root Causes:**
1. Running FastAPI in non-async context
2. Trying to use async library in sync code
3. Jupyter notebook async issues

**Solutions:**

**Fix 1: Verify FastAPI Start Command**
```bash
# Correct
uvicorn app.main:app --reload

# Wrong
python app/main.py
```

**Fix 2: Use Correct Async Library**
```python
# In test files, use:
import asyncio
# Or use pytest-asyncio
```

**Fix 3: Check for Blocking Operations**
```python
# Wrong - blocking
import time
time.sleep(1)

# Right - async
import asyncio
await asyncio.sleep(1)
```

---

### Error: WebSocket Connection Failed

**Symptom:**
```
WebSocket connection to 'ws://localhost:8000/ws/...' failed
# or
Connection refused: [Errno 111]
```

**Root Causes:**
1. Backend not running
2. WebSocket endpoint not available
3. Token invalid
4. Connection timeout

**Solutions:**

**Fix 1: Verify Backend Running**
```bash
# Check if backend is running
curl http://localhost:8000/health

# Expected response
{"status":"ok","service":"SecureNote"}
```

**Fix 2: Check WebSocket Endpoint**
```bash
# In backend logs, should see:
# Uvicorn running on http://0.0.0.0:8000
```

**Fix 3: Verify Token in WebSocket URL**
```javascript
// Frontend code
const token = localStorage.getItem('token');

if (!token) {
    console.error('No token - cannot connect to WebSocket');
}

// Connect with token
const ws = new WebSocket(`ws://localhost:8000/ws/alerts/${token}`);
```

**Fix 4: Increase Timeout**
```bash
# In backend app.main:app config:
# websocket_keepalive_timeout = 60
```

---

## Frontend Errors

### Error: npm: command not found

**Symptom:**
```
npm: command not found
# or
'npm' is not recognized as an internal or external command
```

**Root Causes:**
1. Node.js not installed
2. Node.js not in system PATH
3. Terminal not restarted after installation

**Solutions:**

**Fix 1: Install Node.js**
```
Download from: https://nodejs.org/
- Choose LTS version (16.x or higher)
- Run installer
- Follow default options
```

**Fix 2: Verify Installation**
```bash
node --version
npm --version
npx --version

# Should show versions like:
# v18.17.0
# 9.6.7
```

**Fix 3: Restart Terminal**
```bash
# After installing Node.js, close and reopen terminal
# Then verify again
npm --version
```

**Fix 4: Add to PATH (Advanced)**

**Windows:**
```
System Properties → Environment Variables
→ Path → Add Node.js installation directory
```

---

### Error: Port 3000 already in use

**Symptom:**
```
EADDRINUSE: address already in use :::3000
# or
Port 3000 is in use
```

**Root Causes:**
1. Frontend already running in another terminal
2. Another application using port 3000
3. Previous process not fully closed

**Solutions:**

**Fix 1: Use Different Port**
```bash
npm run dev -- --port 3001
```

**Fix 2: Kill Process on Port**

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

### Error: Cannot find module 'react'

**Symptom:**
```
Cannot find module 'react'
Error: Cannot find module 'react' from '/frontend/src'
```

**Root Causes:**
1. node_modules not installed
2. package.json missing react dependency
3. npm install failed partially

**Solutions:**

**Fix 1: Install Dependencies**
```bash
cd frontend
npm install
```

**Fix 2: Clean Install**
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

**Fix 3: Verify package.json**
```bash
cd frontend
npm list react react-dom
```

---

### Error: Blank Page on Frontend

**Symptom:**
```
Page loads but shows nothing
Browser console shows errors
Network tab shows failed API calls
```

**Root Causes:**
1. Backend not running
2. API URL incorrect
3. CORS error
4. JavaScript syntax error

**Solutions:**

**Fix 1: Check Backend Running**
```bash
curl http://localhost:8000/health
# Should return: {"status":"ok","service":"SecureNote"}
```

**Fix 2: Verify API URL in .env**
```bash
# Check frontend .env
cat .env
# Should contain:
# VITE_API_URL=http://localhost:8000
```

**Fix 3: Check Backend Logs**
```bash
# In backend terminal, look for:
# CORS errors
# API endpoint not found
# Database connection errors
```

**Fix 4: Check Browser Console**
```javascript
// Open browser Developer Tools (F12)
// Check Console tab for:
// - API call errors
// - Module not found errors
// - Syntax errors

// Common fix: Clear cache
// Ctrl+Shift+Delete (Chrome/Firefox)
// Cmd+Shift+Delete (Mac)
```

---

## Database Errors

### Error: Database locked

**Symptom:**
```
sqlite3.OperationalError: database is locked
# or
cannot open resource for writing
```

**Root Causes:**
1. Multiple processes accessing SQLite simultaneously
2. Database file in read-only directory
3. Database file corrupted

**Solutions:**

**Fix 1: Restart Backend**
```bash
# Stop backend (Ctrl+C)
# Wait 5 seconds
# Restart backend
uvicorn app.main:app --reload
```

**Fix 2: Close All Connections**
```bash
# Kill all Python processes
pkill -f python  # Mac/Linux
taskkill /F /IM python.exe  # Windows

# Restart backend
```

**Fix 3: Reset Database**
```bash
# Delete corrupted database
rm securenote.db  # Mac/Linux
del securenote.db  # Windows

# Backend will auto-create on next start
```

**Fix 4: Change Database Location**
```bash
# In .env
DATABASE_URL=sqlite:///database/securenote.db

# Or use PostgreSQL
DATABASE_URL=postgresql://user:pass@localhost/securenote
```

---

### Error: No such table: users

**Symptom:**
```
sqlite3.OperationalError: no such table: users
# or
ProgrammingError: table "users" does not exist
```

**Root Causes:**
1. Database not initialized
2. Migrations not run
3. Database file removed

**Solutions:**

**Fix 1: Remove Database (Auto-initializes)**
```bash
# Stop backend
rm securenote.db  # Mac/Linux
del securenote.db  # Windows

# Restart backend
# Database auto-creates with schema
```

**Fix 2: Check database/db.py**
```bash
# Verify init_db() is called in main.py
grep -n "init_db" backend/app/main.py

# Should show the function call
```

**Fix 3: Manually Initialize**
```bash
# Run Python script to init
python << 'EOF'
from database.db import init_db
init_db()
print("Database initialized")
EOF
```

---

## CORS Errors

### Error: Access to XMLHttpRequest blocked by CORS

**Symptom:**
```
Access to XMLHttpRequest at 'http://localhost:8000/api/...' 
from origin 'http://localhost:3000' has been blocked by CORS policy
```

**Root Causes:**
1. CORS not configured in backend
2. Origins not whitelisted
3. Credentials not allowed

**Solutions:**

**Fix 1: Verify CORS Configuration**
```bash
grep -A 10 "CORSMiddleware" backend/app/main.py

# Should contain:
# allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"]
# allow_credentials=True
```

**Fix 2: Add Frontend URL to CORS**
```python
# In backend/app/main.py
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173"  # Add if using Port 5173
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**Fix 3: Restart Backend**
```bash
# Save changes
# Stop backend (Ctrl+C)
# Restart backend
uvicorn app.main:app --reload
```

---

## Dependency Conflicts

### Error: pip install fails with version conflicts

**Symptom:**
```
ERROR: pip's dependency resolver does not currently take into account 
all the packages that are installed
```

**Root Causes:**
1. Conflicting package versions
2. Incompatible dependencies
3. Old package versions

**Solutions:**

**Fix 1: Upgrade pip**
```bash
pip install --upgrade pip setuptools wheel
```

**Fix 2: Fresh Virtual Environment**
```bash
# Windows
rmdir /s venv
python -m venv venv
venv\Scripts\activate
pip install -r backend/requirements.txt

# Mac/Linux
rm -rf venv
python3 -m venv venv
source venv/bin/activate
pip install -r backend/requirements.txt
```

**Fix 3: Check Requirements Compatibility**
```bash
# Verify all packages compatible
pip list

# Check specific versions
pip show fastapi
pip show uvicorn
pip show cryptography
```

---

## Performance Issues

### Error: API calls taking too long

**Symptom:**
```
Slow response times (> 1 second)
API calls timing out
Frontend appears frozen
```

**Root Causes:**
1. Full database loaded into memory
2. Inefficient database queries
3. Large file operations
4. Blocking operations

**Solutions:**

**Fix 1: Check Database Performance**
```bash
# Test query speed
sqlite3 securenote.db

# In SQLite:
.timer ON
SELECT COUNT(*) FROM notes;
SELECT * FROM notes WHERE user_id = 1;
```

**Fix 2: Monitor Backend Performance**
```bash
# In backend logs, look for:
# - Query execution times
# - Memory usage
# - CPU usage
```

**Fix 3: Profile Backend**
```bash
# Install profiler
pip install line_profiler

# Profile specific function
kernprof -l -v backend/app/main.py
```

**Fix 4: Use Streaming for Large Data**
```python
# Wrong - loads all into memory
data = db.query(Note).all()

# Right - streams data
for note in db.query(Note).all():
    yield note
```

---

## Network Issues

### Error: Connection refused

**Symptom:**
```
Failed to connect to server
Connection refused: [Errno 111]
ConnectionError: ('Connection aborted.',)
```

**Root Causes:**
1. Backend not running
2. Wrong host/port
3. Firewall blocking
4. Network issue

**Solutions:**

**Fix 1: Check Backend Running**
```bash
# Test backend endpoint
curl http://localhost:8000/health

# Or
curl http://127.0.0.1:8000/health
```

**Fix 2: Check Correct Port**
```bash
# In backend logs
# Should see: Uvicorn running on http://0.0.0.0:8000

# Change if needed:
uvicorn app.main:app --reload --port 8001
```

**Fix 3: Check Firewall**

**Windows:**
```bash
# Temporarily disable firewall for testing
netsh advfirewall set allprofiles state off

# Re-enable after testing
netsh advfirewall set allprofiles state on
```

**Fix 4: Test from Different Machine**
```bash
# If on network, replace localhost with machine IP
# Get IP:
ipconfig  # Windows
ifconfig  # Mac/Linux
```

---

## Environment Variable Issues

### Error: KeyError: 'JWT_SECRET_KEY'

**Symptom:**
```
KeyError: 'JWT_SECRET_KEY'
# or
KeyError: 'DATABASE_URL'
```

**Root Causes:**
1. .env file not found
2. Environment variables not loaded
3. Variable name typo

**Solutions:**

**Fix 1: Verify .env File**
```bash
# Check file exists
ls -la .env  # Mac/Linux
dir .env    # Windows

# Check file not empty
cat .env  # Mac/Linux
type .env  # Windows
```

**Fix 2: Verify .env Contents**
```bash
# Should contain:
JWT_SECRET_KEY=...
DATABASE_URL=...
VITE_API_URL=...

# Check no spaces around =
# ❌ JWT_SECRET_KEY = value  (wrong)
# ✅ JWT_SECRET_KEY=value    (correct)
```

**Fix 3: Verify Load in Code**
```python
# In backend/app/main.py
from dotenv import load_dotenv
load_dotenv()

# Or check environment variable loading
import os
print(os.getenv('JWT_SECRET_KEY'))
```

**Fix 4: Reload Environment**
```bash
# Stop backend
Ctrl+C

# Reactivate venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # Mac/Linux

# Restart backend
uvicorn app.main:app --reload
```

---

## Recovery Checklist

If all else fails:

1. **Clean Frontend**
```bash
cd frontend
rm -rf node_modules package-lock.json
rm -rf .vite dist
npm install
npm run dev
```

2. **Clean Backend**
```bash
# Exit venv
deactivate

# Delete venv
rm -rf venv

# Create fresh venv and install
python -m venv venv
venv\Scripts\activate  # Windows
source venv/bin/activate  # Mac/Linux
pip install -r backend/requirements.txt
```

3. **Reset Database**
```bash
# Remove database
rm securenote.db

# Backend auto-creates on restart
```

4. **Full System Restart**
```bash
# Close all terminals
# Close all applications
# Restart computer
# Start fresh
```

---

## Getting Help

### Before Asking for Help

1. [ ] Read error message completely
2. [ ] Check relevant section in this guide
3. [ ] Try suggested fix
4. [ ] Check backend logs
5. [ ] Check browser console
6. [ ] Try clean install if still fails

### Provide When Asking

1. Full error message
2. Terminal output where error occurred
3. Frontend browser console output
4. Steps to reproduce
5. Operating system
6. Python/Node.js versions
7. What you tried already

---

**Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Ready for Troubleshooting
