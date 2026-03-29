# SecureNote - Installation Verification & Readiness Checklist

## Pre-Installation Checklist

### System Requirements
- [ ] Windows/Mac/Linux with 2GB+ RAM
- [ ] 500MB+ free disk space
- [ ] Administrator/sudo access
- [ ] Internet connection

### Required Software
- [ ] Python 3.9 or higher installed
- [ ] Node.js 16 or higher installed
- [ ] npm package manager available
- [ ] Git (optional, for version control)
- [ ] Docker Desktop (optional, for containerization)

### Verify Requirements
```bash
# Check Python
python --version          # Windows
python3 --version        # Mac/Linux
# Should show: Python 3.9.0 or higher

# Check Node
node --version
npm --version
# Should show: v16.0.0 or higher, npm 8.0.0 or higher
```

---

## Installation Verification (Step-by-Step)

### ✅ Step 1: Backend Package Installation

**Action:** Verify all Python packages installed correctly

```bash
# Activate virtual environment
venv\Scripts\activate     # Windows
source venv/bin/activate # Mac/Linux

# Verify each package
pip show fastapi
pip show uvicorn
pip show cryptography
pip show bcrypt
pip show websockets
pip show sqlalchemy
```

**Expected:**
```
Name: fastapi
Version: 0.104.1
Location: /path/to/venv/lib/python3.10/site-packages
```

**Checklist:**
- [ ] fastapi installed
- [ ] uvicorn installed with [standard] extras
- [ ] cryptography installed
- [ ] bcrypt installed
- [ ] websockets installed
- [ ] sqlalchemy installed
- [ ] asyncpg installed
- [ ] python-dotenv installed
- [ ] All other required packages installed
- [ ] Total packages: 18+ in `pip list`

---

### ✅ Step 2: Frontend Package Installation

**Action:** Verify all Node packages installed correctly

```bash
cd frontend
npm list --depth=0
```

**Expected output:**
```
securenote-frontend
├── react@18.2.0
├── react-dom@18.2.0
├── react-router-dom@6.18.0
├── axios@1.6.5
├── @vitejs/plugin-react@4.2.0
├── vite@5.0.0
├── tailwindcss@3.3.6
├── postcss@8.4.31
├── autoprefixer@10.4.16
└── (4 more dependencies)
```

**Checklist:**
- [ ] react installed
- [ ] react-dom installed
- [ ] react-router-dom installed
- [ ] axios installed
- [ ] vite installed
- [ ] tailwindcss installed
- [ ] postcss installed
- [ ] autoprefixer installed
- [ ] node_modules directory created
- [ ] package-lock.json created
- [ ] Tailwind CSS config file exists

```bash
cd ..
```

---

### ✅ Step 3: Environment Configuration

**Action:** Verify .env file with required variables

```bash
# Check .env exists
ls -la .env

# View contents
cat .env
```

**Required variables in .env:**
```
✓ JWT_SECRET_KEY
✓ BACKEND_ENCRYPTION_KEY
✓ DATABASE_URL
✓ VITE_API_URL
✓ ENVIRONMENT
✓ BACKEND_HOST
✓ BACKEND_PORT
✓ FRONTEND_PORT
```

**Checklist:**
- [ ] .env file exists in project root
- [ ] JWT_SECRET_KEY set
- [ ] BACKEND_ENCRYPTION_KEY set
- [ ] DATABASE_URL set
- [ ] VITE_API_URL set  to http://localhost:8000
- [ ] No spaces around = signs
- [ ] No special characters causing parse errors
- [ ] File not empty

---

### ✅ Step 4: Backend Health Check

**Action:** Start backend and verify it initializes correctly

```bash
# Navigate to backend
cd backend

# Start backend server
uvicorn app.main:app --reload
```

**Expected output:**
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
INFO:     Application startup complete
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

**Checklist (in backend terminal):**
- [ ] No import errors
- [ ] No database errors
- [ ] Application startup completes
- [ ] Server running on port 8000
- [ ] Ready for requests

**Checklist (test from another terminal):**
```bash
# Test health endpoint
curl http://localhost:8000/health
# Expected: {"status":"ok","service":"SecureNote"}

# Test API documentation
curl http://localhost:8000/docs | grep -c "FastAPI"
# Expected: Returns HTML with swagger UI
```

- [ ] Health endpoint responds
- [ ] API docs endpoint responds
- [ ] No CORS errors
- [ ] No database connection errors
- [ ] Backend ready to accept requests

**Checklist (stop backend):**
```bash
# Press Ctrl+C in backend terminal
```

- [ ] Backend stops cleanly
- [ ] No errors on exit

---

### ✅ Step 5: Frontend Health Check

**Action:** Start frontend and verify it loads correctly

```bash
# Navigate to frontend
cd ../frontend

# Start frontend dev server
npm run dev
```

**Expected output:**
```
VITE v5.0.0  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

Or:
```
Local:   http://localhost:3000/
```

**Checklist (in frontend terminal):**
- [ ] No build errors
- [ ] Vite dev server starts
- [ ] HMR (Hot Module Reload) ready
- [ ] Server running on port 3000 or 5173
- [ ] Ready for connections

**Checklist (in browser):**
```
Navigate to: http://localhost:3000 (or http://localhost:5173)
```

- [ ] Landing page loads
- [ ] No 404 errors
- [ ] Navigation links visible
- [ ] Styling loads (Tailwind CSS applied)
- [ ] No console errors in browser
- [ ] No broken images/assets

**Checklist (test from API perspective):**
```bash
curl http://localhost:3000 | grep -c "SecureNote"
# Should show content with SecureNote text
```

- [ ] Frontend HTML loads
- [ ] Page title or branding visible
- [ ] Assets served correctly

**Checklist (stop frontend):**
```bash
# Press Ctrl+C in frontend terminal
```

- [ ] Frontend stops cleanly
- [ ] No errors on exit

---

### ✅ Step 6: Database Initialization

**Action:** Verify database auto-creates and initializes schema

```bash
# Backend already started in previous step
# It should auto-initialize database

# Check database file exists
ls -la securenote.db

# Verify tables created
sqlite3 securenote.db ".tables"
# Expected: login_attempts notes security_alerts users
```

**Checklist:**
- [ ] securenote.db file created
- [ ] File size > 0 bytes
- [ ] users table exists
- [ ] notes table exists
- [ ] login_attempts table exists
- [ ] security_alerts table exists
- [ ] All tables have columns defined

**Database schema verification:**
```bash
sqlite3 securenote.db ".schema"
```

- [ ] Users table has id, username, email, etc.
- [ ] Notes table has id, user_id, ciphertext, etc.
- [ ] Foreign keys defined
- [ ] Primary keys defined
- [ ] Indexes created

---

### ✅ Step 7: API Endpoints Verification

**Action:** Test key API endpoints

```bash
# Start backend terminal again if not running
cd backend
uvicorn app.main:app --reload
```

**Test 1: Health Check**
```bash
curl http://localhost:8000/health
# Expected: {"status":"ok","service":"SecureNote"}
```

- [ ] Responds with 200 status
- [ ] JSON response valid
- [ ] status field is "ok"

**Test 2: Register User**
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
# Expected: User created with id, username, email
```

- [ ] Returns 200 or 201
- [ ] User record created
- [ ] Password hashed (not in response)
- [ ] MFA not enabled by default

**Test 3: Login**
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "TestPass123!"
  }'
# Expected: JWT token returned
```

- [ ] Returns 200 status
- [ ] access_token field present
- [ ] token_type field is "bearer"
- [ ] Token is valid JWT format

**Test 4: Create Note**
```bash
# First get JWT token from login above
TOKEN="<token_from_login>"

curl -X POST http://localhost:8000/api/v1/notes/save \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "title": "Test Note",
    "ciphertext": "abc123def456"
  }'
# Expected: Note created
```

- [ ] Returns 200 or 201
- [ ] Note id returned
- [ ] Created timestamp present
- [ ] Ownership set to current user

**Test 5: Get Notes**
```bash
curl http://localhost:8000/api/v1/notes \
  -H "Authorization: Bearer $TOKEN"
# Expected: List of notes
```

- [ ] Returns 200 status
- [ ] Array of notes returned
- [ ] Each note has id, title, ciphertext
- [ ] Only user's own notes returned

**Test 6: API Documentation**
```bash
curl http://localhost:8000/docs
# Expected: Swagger UI
```

- [ ] Returns 200 status
- [ ] HTML contains Swagger UI
- [ ] All endpoints documented
- [ ] Try-it-out feature works

**Checklist:**
- [ ] Health endpoint works
- [ ] Register endpoint works
- [ ] Login endpoint works
- [ ] Token generation works
- [ ] Create note endpoint works
- [ ] Get notes endpoint works
- [ ] API docs page loads
- [ ] All response codes correct
- [ ] Error handling works

---

### ✅ Step 8: WebSocket Connectivity

**Action:** Verify WebSocket support works

**Test from JavaScript console (in browser at frontend URL):**
```javascript
// Open browser console (F12)
// Go to http://localhost:3000

// Paste in console:
const token = "your_jwt_token_here";
const ws = new WebSocket(`ws://localhost:8000/ws/alerts/${token}`);

ws.onopen = () => {
    console.log("WebSocket connected");
};

ws.onerror = (error) => {
    console.error("WebSocket error:", error);
};

ws.onmessage = (event) => {
    console.log("Alert:", event.data);
};

ws.onclose = () => {
    console.log("WebSocket closed");
};
```

**Expected:**
```javascript
WebSocket connected  // in browser console
```

**Checklist:**
- [ ] WebSocket connection established
- [ ] No connection errors
- [ ] Can send/receive messages
- [ ] Connection closes cleanly
- [ ] Real-time alerts working

---

### ✅ Step 9: Rate Limiting Verification

**Action:** Test rate limiting in action

```bash
# Test login rate limiting (max 5/min per IP)
for i in {1..6}; do
  echo "Attempt $i:"
  curl -X POST http://localhost:8000/api/v1/auth/login \
    -H "Content-Type: application/json" \
    -d '{
      "username": "test",
      "password": "wrong"
    }'
  echo ""
  sleep 1
done

# Should block after 5 attempts
```

**Expected:**
- [ ] First 5 attempts return 401 (invalid credentials)
- [ ] 6th attempt returns 429 (rate limited)
- [ ] Response includes Retry-After header
- [ ] Rate limit resets after 1 minute

**Checklist:**
- [ ] Rate limiting works
- [ ] 429 status returned
- [ ] Per-IP tracking works
- [ ] Limits are configurable
- [ ] Headers present on response

---

### ✅ Step 10: Encryption Verification

**Action:** Test AES-256 encryption roundtrip

```bash
# From backend Python environment
python << 'EOF'
from app.services.crypto import derive_key, encrypt, decrypt
import asyncio

# Test encryption
data = "This is a secret note"
password = "SuperSecretPassword123"

# Derive key
key = asyncio.run(derive_key(password, data.encode()[:16]))

# Encrypt
result = asyncio.run(encrypt(data, key))
print(f"Encrypted: {result['ciphertext'][:50]}...")

# Decrypt
decrypted = asyncio.run(decrypt(
    result['ciphertext'],
    result['iv'],
    key
))

print(f"Decrypted: {decrypted}")
print(f"Match: {decrypted == data}")
EOF
```

**Expected:**
```
Encrypted: 5f8a9b2c3d4e5f6a7b8c9d0e1f2a3b4c5d...
Decrypted: This is a secret note
Match: True
```

**Checklist:**
- [ ] Encryption produces ciphertext
- [ ] Decryption recovers plaintext
- [ ] Roundtrip works correctly
- [ ] IV generated randomly
- [ ] Key derivation works
- [ ] No plaintext logged

---

### ✅ Step 11: Anomaly Detection Verification

**Action:** Test threat detection algorithm

```bash
# From backend Python environment
python << 'EOF'
from app.services.anomaly import analyze_login

# Test cases
test_cases = [
    # (wrong_password_count, forgot_password_count, hour, expected_risk)
    (0, 0, 14, "LOW"),
    (5, 0, 14, "MEDIUM"),
    (10, 0, 14, "HIGH"),
    (0, 0, 3, "MEDIUM"),  # Late night
    (3, 3, 14, "MEDIUM"),
]

for wrong, forgot, hour, expected in test_cases:
    result = analyze_login(wrong, forgot, hour)
    actual = result['risk_level']
    status = "✓" if actual == expected else "✗"
    print(f"{status} wrong={wrong}, forgot={forgot}, hour={hour} → {actual} (expected {expected})")
    print(f"   Score: {result['score']}, Anomaly: {result['is_anomaly']}")
EOF
```

**Expected:**
```
✓ wrong=0, forgot=0, hour=14 → LOW (expected LOW)
   Score: 0.0, Anomaly: False
✓ wrong=5, forgot=0, hour=14 → MEDIUM (expected MEDIUM)
   Score: 0.60, Anomaly: True
...
```

**Checklist:**
- [ ] Anomaly detection runs without error
- [ ] Risk levels computed correctly
- [ ] O(1) complexity verified (fixed operations)
- [ ] Score ranges 0.0-1.0
- [ ] Anomaly flag set appropriately

---

### ✅ Step 12: Complete Application Flow

**Action:** Test full end-to-end workflow

1. **Start Backend & Frontend**
```bash
# Terminal 1: Backend
cd backend
uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend
npm run dev
```

2. **Register User**
   - Visit http://localhost:3000
   - Click "Sign Up"
   - Fill form: username=testuser2, email=test2@test.com, password=Test123!
   - Submit
   - Expected: Redirect to login or dashboard

- [ ] Registration form works
- [ ] Validation messages show
- [ ] User created in database
- [ ] Password hashed securely

3. **Login**
   - Enter credentials
   - Submit
   - Expected: Redirect to dashboard

- [ ] Login form works
- [ ] JWT token stored in browser
- [ ] Dashboard loads
- [ ] User info displayed

4. **Create Encrypted Note**
   - Click "New Note"
   - Enter title: "My First Note"
   - Enter content: "This is a secret"
   - Enter password for encryption
   - Click Save
   - Expected: Note encrypted and saved

- [ ] Note created
- [ ] Encryption works (ciphertext in DB)
- [ ] Note appears in list
- [ ] Backend never sees plaintext

5. **View Note**
   - Click note in list
   - Editor opens with ciphertext decrypted
   - Expected: Content visible

- [ ] Note loads
- [ ] Decryption works in browser
- [ ] Content matches original
- [ ] Edit works if needed

6. **Logout**
   - Click Logout
   - Expected: Redirect to login

- [ ] Session cleared
- [ ] Token removed from storage
- [ ] Cannot access dashboard without login

**Checklist:**
- [ ] Full workflow completes
- [ ] UI is responsive
- [ ] No errors in console
- [ ] No errors in backend logs
- [ ] Data persists
- [ ] Encryption/decryption works

---

## Final Verification Checklist

### Code Quality
- [ ] No Python syntax errors: `python -m py_compile backend/**/*.py`
- [ ] No JavaScript errors: `cd frontend && npm run build`
- [ ] All imports working
- [ ] No placeholder code or TODOs
- [ ] Proper error handling in place

### Performance
- [ ] Backend responds < 500ms for typical requests
- [ ] Frontend loads < 3 seconds
- [ ] No memory leaks on sustained load
- [ ] Database queries use indexes
- [ ] Rate limiter is O(1) complexity

### Security
- [ ] Passwords hashed with bcrypt
- [ ] Sensitive data never logged
- [ ] CORS properly configured
- [ ] JWT tokens have expiration
- [ ] Encryption keys never in code
- [ ] SQL injection protection (parameterized queries)
- [ ] XSS protection (React escaping)

### Documentation
- [ ] README.md complete and accurate
- [ ] SETUP_GUIDE.md covers all steps
- [ ] TERMINAL_COMMANDS.md has all commands
- [ ] TROUBLESHOOTING.md addresses common issues
- [ ] DOCKER_SETUP.md for containerization
- [ ] Code comments where needed
- [ ] API documentation available at /docs

### Testing
- [ ] All 12 API endpoints tested
- [ ] WebSocket connections tested
- [ ] Database operations tested
- [ ] Encryption/decryption tested
- [ ] Rate limiting tested
- [ ] Anomaly detection tested
- [ ] Error cases handled properly

### Deployment Ready
- [ ] Requirements.txt complete
- [ ] Package.json complete
- [ ] Docker files valid
- [ ] Environment variables documented
- [ ] No hardcoded secrets
- [ ] Health check endpoints work
- [ ] Graceful shutdown implemented

---

## Readiness Scorecard

| Component | Status | Notes |
|-----------|--------|-------|
| Python Environment | ✅ | Virtual env with all packages |
| Node Environment | ✅ | node_modules installed, npm ready |
| Backend Services | ✅ | FastAPI, Uvicorn, crypto, auth |
| Frontend Build | ✅ | Vite, React, Tailwind CSS, routing |
| Database | ✅ | SQLite auto-initialized with schema |
| Configuration | ✅ | .env file with all required vars |
| API Endpoints | ✅ | 12 endpoints (11 REST + 1 WebSocket) |
| Health Checks | ✅ | Backend and frontend respond |
| Security | ✅ | Encryption, auth, rate limiting |
| Documentation | ✅ | All guides created and complete |

---

## Sign-Off

**Installation Date:** _______________________

**Verified By:** _______________________

**System:** _______________________

**Python Version:** _______________________

**Node Version:** _______________________

**All Checklist Items Complete:** ☐ YES ☐ NO

**Ready for Deployment:** ☐ YES ☐ NO

**Notes/Issues:**
_____________________________________________________________________________
_____________________________________________________________________________

---

## Next Steps After Verification

1. ✅ **Development:**
   - Use TERMINAL_COMMANDS.md for daily work
   - Backend auto-reloads on file changes
   - Frontend hot-reloads on file changes

2. ✅ **Testing:**
   - Follow TESTING.md for test scenarios
   - Test all rate limits
   - Test all error conditions

3. ✅ **Deployment:**
   - Use DOCKER_SETUP.md for containerization
   - Follow DEPLOYMENT.md for production
   - Use TROUBLESHOOTING.md for any issues

4. ✅ **Maintenance:**
   - Monitor logs regularly
   - Check database size growth
   - Update dependencies periodically
   - Backup database regularly

---

**Version:** 1.0
**Last Updated:** March 2024
**Status:** ✅ Complete & Ready to Use
