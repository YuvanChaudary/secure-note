# 🎯 START HERE - SecureNote Installation Guide

## ⚡ TL;DR (30 seconds)

```bash
# One line setup (Windows)
python -m venv venv && venv\Scripts\activate && pip install -r backend\requirements.txt && cd frontend && npm install && cd ..

# Then run (Terminal 1)
cd backend && uvicorn app.main:app --reload

# Then run (Terminal 2)
cd frontend && npm run dev

# Visit
http://localhost:3000
```

---

## ✅ Pre-Flight Check (1 minute)

### Do You Have These?

```bash
# Check Python
python --version
# Should show: Python 3.9.0 or higher

# Check Node
node --version
npm --version
# Should show: v16.0.0 or higher for Node
```

✅ If both show versions → **Continue to next section**
❌ If missing → **Install from:**
- Python: https://www.python.org/downloads/
- Node: https://nodejs.org/

---

## 🚀 Installation (Choose Your Method)

### Method 1: Automated Setup (RECOMMENDED)

**Windows:**
```bash
cd e:\hire\ 4\ thon\securenote
SETUP_COMPLETE.bat
```

**Mac/Linux:**
```bash
cd e:/hire\ 4\ thon/securenote
chmod +x SETUP_COMPLETE.sh
./SETUP_COMPLETE.sh
```

**What it does:**
- Creates Python virtual environment
- Installs all backend dependencies (18 packages)
- Installs all frontend dependencies
- Provides next steps

**Time:** ~12 minutes

---

### Method 2: Manual Step-by-Step

**Step 1: Python Environment**
```bash
cd e:\hire\ 4\ thon\securenote

# Create virtual environment
python -m venv venv

# Activate it (Windows)
venv\Scripts\activate

# Or activate it (Mac/Linux)
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip
```

**You should see:** `(venv)` at start of terminal line

**Step 2: Backend Dependencies**
```bash
# Still in project root with venv activated
pip install -r backend/requirements.txt
```

**Expected:** Success message with 18+ packages

**Step 3: Frontend Dependencies**
```bash
cd frontend
npm install
cd ..
```

**Expected:** `added XXX packages` message

**Step 4: Verify**
```bash
# Test Python packages
python -c "import fastapi; print('✓ FastAPI OK')"

# Test Node packages
npm list react
```

---

### Method 3: Docker (FASTEST)

```bash
cd e:\hire\ 4\ thon\securenote
docker-compose up --build
```

**What it does:**
- Builds backend container
- Builds frontend container
- Starts both services
- Sets up networking

**Time:** ~5 minutes

---

## ▶️ Start Running

### Starting Backend

**Terminal 1:**
```bash
# Navigate to backend
cd backend

# If not already activated (Windows)
venv\Scripts\activate

# Or Mac/Linux
source ../venv/bin/activate

# Start server
uvicorn app.main:app --reload
```

**Expected Output:**
```
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:8000
INFO:     Application startup complete
```

**✓ Backend is running!**

### Starting Frontend

**Terminal 2 (NEW):**
```bash
# Navigate to frontend
cd frontend

# Start dev server
npm run dev
```

**Expected Output:**
```
VITE v5.0.0  ready in XXX ms

➜  Local:   http://localhost:3000/
```

Or possibly port 5173. Either way is fine.

**✓ Frontend is running!**

---

## 🌐 Visit Your App

**Open Browser:**
```
http://localhost:3000
```

**You should see:**
- ✓ SecureNote landing page
- ✓ Dark theme (Tailwind CSS)
- ✓ Navigation links
- ✓ "Sign Up" button

**✓ Application is running!**

---

## ✅ Quick Health Checks

### Backend Health

**Terminal 3 (or just browser):**
```bash
curl http://localhost:8000/health
```

**Expected response:**
```json
{"status":"ok","service":"SecureNote"}
```

### API Documentation

**In Browser:**
```
http://localhost:8000/docs
```

**You should see:**
- ✓ Swagger UI
- ✓ All 12 endpoints listed
- ✓ Try it out button works

### Database Check

**Terminal 3:**
```bash
ls -la securenote.db
# Should exist and be > 0 bytes
```

---

## 🎮 Test It Out (2 minutes)

### 1. Create Account

1. Go to http://localhost:3000
2. Click "Sign Up"
3. Enter:
   - Username: `testuser`
   - Email: `test@example.com`
   - Password: `TestPass123!`
4. Click "Register"

**Expected:** Account created, redirected to

 login

### 2. Login

1. Enter credentials from above
2. Click "Login"

**Expected:** Redirected to dashboard

### 3. Create Note

1. Click "New Note"
2. Enter title: `My First Note`
3. Enter content: `This is secret text`
4. Click "Save"

**Expected:** Note encrypted and saved

### 4. View Note

1. Click on note in list
2. Content should decrypt and display

**Expected:** See your original text

---

## ⚠️ Common Issues (RIGHT NOW)

### Issue: "Command not found: python"

**Solution:**
```bash
# Python not installed or not in PATH
# Download: https://www.python.org/downloads/
# Restart terminal after installing
python --version
```

### Issue: "Command not found: npm"

**Solution:**
```bash
# Node.js not installed or not in PATH
# Download: https://nodejs.org/
# Restart terminal after installing
npm --version
```

### Issue: Port 8000 already in use

**Solution:**
```bash
# Find what's using port 8000
netstat -ano | findstr :8000

# Kill it
taskkill /PID <PID> /F

# Or use different port
uvicorn app.main:app --reload --port 8001
```

### Issue: Port 3000 already in use

**Solution:**
```bash
# Use different port
npm run dev -- --port 3001
```

### Issue: "ModuleNotFoundError: No module named 'fastapi'"

**Solution:**
```bash
# Virtual environment not activated or packages not installed
venv\Scripts\activate  # Windows
source venv/bin/activate  # Mac/Linux

# Reinstall packages
pip install -r backend/requirements.txt
```

### Issue: Blank page loads at localhost:3000

**Solution:**
1. Check backend is running (see terminal for "Uvicorn running")
2. Check browser console (F12) for errors
3. Try: `curl http://localhost:8000/health`
4. If error, restart both servers

---

## 📚 Where to Go From Here

### For Installation Help
→ **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Complete walkthrough

### For All Commands
→ **[TERMINAL_COMMANDS.md](TERMINAL_COMMANDS.md)** - CLI reference

### For Errors
→ **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** - 20+ error solutions

### For Verification
→ **[VERIFICATION_CHECKLIST.md](VERIFICATION_CHECKLIST.md)** - Complete workflow

### For Testing
→ **[TESTING.md](TESTING.md)** - 50+ test scenarios

### For Docker
→ **[DOCKER_SETUP.md](DOCKER_SETUP.md)** - Container deployment

### For Production
→ **[DEPLOYMENT.md](DEPLOYMENT.md)** - Production guide

### Navigation
→ **[SETUP_INDEX.md](SETUP_INDEX.md)** - Complete navigation

---

## 🎯 Success Checklist

After getting it running, you should have:

- [ ] Virtual environment created
- [ ] Backend dependencies installed (18 packages)
- [ ] Frontend dependencies installed
- [ ] Backend running on http://localhost:8000
- [ ] Frontend running on http://localhost:3000
- [ ] Health check returns OK
- [ ] Can register user
- [ ] Can login
- [ ] Can create encrypted note
- [ ] Database auto-created (securenote.db)

**If all checked:** ✅ **YOU'RE READY TO CODE!**

---

## 🆘 Stuck? Do This

1. **Read error message carefully** (copy full text)
2. **Search this in TROUBLESHOOTING.md:**
   `Ctrl+F` then paste error
3. **Follow the solution steps**
4. **Re-run the command**
5. **Check if it works now**

If still stuck:
→ **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)** has 20+ common errors with solutions

---

## ⏱️ Time Budget

| Task | Time |
|------|------|
| Install dependencies | 12 min |
| Start backend | 1 min |
| Start frontend | 1 min |
| Health checks | 2 min |
| Test features | 3 min |
| **Total** | **~20 min** |

---

## 🚀 Next Steps (After Success)

1. **Create test account**
2. **Test encryption** (create note)
3. **Test MFA** (setup 2-factor)
4. **Read project** (README.md)
5. **Explore API** (http://localhost:8000/docs)
6. **Run tests** (TESTING.md)
7. **Deploy** (DEPLOYMENT.md or DOCKER_SETUP.md)

---

## 📞 Need Help?

### Quick Reference

| Question | Answer |
|----------|--------|
| How do I install? | This document + SETUP_GUIDE.md |
| What commands do I use? | TERMINAL_COMMANDS.md |
| I got an error | TROUBLESHOOTING.md |
| How do I verify? | VERIFICATION_CHECKLIST.md |
| How do I test? | TESTING.md |
| How do I deploy? | DEPLOYMENT.md |

---

## 🎓 Learning Path

**Beginner:**
1. Follow this guide
2. Read README.md
3. Complete first test

**Developer:**
1. Read TERMINAL_COMMANDS.md
2. Explore API docs
3. Run test scenarios

**DevOps:**
1. Read DOCKER_SETUP.md
2. Read DEPLOYMENT.md
3. Setup production

---

## ✨ What You're Running

### Backend (Python/FastAPI)
- ✅ 18 production packages
- ✅ 12 API endpoints
- ✅ JWT authentication
- ✅ AES-256 encryption
- ✅ WebSocket real-time
- ✅ Rate limiting
- ✅ Threat detection

### Frontend (React/Vite)
- ✅ Modern React 18
- ✅ Hot module replacement
- ✅ Tailwind CSS
- ✅ React Router
- ✅ WebCrypto encryption
- ✅ WebSocket support
- ✅ Dark theme UI

### Database (SQLite)
- ✅ Auto-initialization
- ✅ 4 optimized tables
- ✅ Foreign keys
- ✅ Indexes
- ✅ Zero configuration

---

## 💡 Pro Tips

1. **Keep multiple terminals open**
   - Terminal 1: Backend
   - Terminal 2: Frontend
   - Terminal 3: Testing/debugging

2. **Use API docs for testing**
   - Visit http://localhost:8000/docs
   - Try endpoints directly in browser

3. **Check logs first**
   - Backend logs in backend terminal
   - Frontend logs in browser console (F12)

4. **Save frequently**
   - Frontend auto-reloads on save
   - Backend auto-reloads on save

5. **Know the commands**
   - Ctrl+C to stop services
   - `source venv/bin/activate` to activate venv
   - `npm run dev` for frontend dev mode

---

## 🎉 Ready?

**Everything is installed. Everything is configured.**

**You just need to:**

1. Open Terminal 1: Start backend
2. Open Terminal 2: Start frontend
3. Open Browser: Visit http://localhost:3000
4. Start building!

```
✅ SETUP COMPLETE
✅ READY TO RUN
✅ LET'S GO! 🚀
```

---

**Questions?** See [documentation files listed above]

**Stuck?** See [TROUBLESHOOTING.md](TROUBLESHOOTING.md)

**Want more detail?** See [SETUP_GUIDE.md](SETUP_GUIDE.md)

**Everything ready?** [Start here → Terminal 1](README.md)

---

**Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Ready to Use

**Happy Coding! 🎉**
