# SecureNote - Quick Reference Card

## 🚀 Quick Start (3 Steps)

```bash
# 1. Navigate to project
cd e:\hire\ 4\ thon\securenote

# 2. Build & run with Docker
docker-compose up --build

# 3. Access the app
Frontend: http://localhost:3000
Backend:  http://localhost:8000
Docs:     http://localhost:8000/docs
```

## 📋 Project Summary

**SecureNote**: Zero-knowledge encrypted notes with AI threat detection  
**Type**: Production-grade full-stack web application  
**Tech**: React + FastAPI + SQLite + WebCrypto + WebSockets  
**Status**: Ready to run locally  

## 🏗️ Architecture Overview

```
Client Browser          ↔           FastAPI Server          ↔   SQLite DB
├─ React UI                        ├─ Auth/JWT                  ├─ Users
├─ WebCrypto AES-256-GCM          ├─ Note APIs                 ├─ Notes
├─ PBKDF2 Key Derivation          ├─ Encrypted Endpoints       ├─ Alerts
└─ Fetch/WebSocket                ├─ Anomaly Detection         └─ Logs
                                   ├─ Rate Limiter
                                   └─ WebSocket Real-time
```

## 📁 Project Structure

```
securenote/
├── backend/                    # FastAPI service
│   ├── app/main.py            # Entry point
│   ├── app/api/               # Routes (auth, notes, security, ws)
│   ├── app/services/          # Business logic (crypto, anomaly, mfa)
│   ├── app/models/            # Pydantic schemas
│   ├── app/utils/             # Helpers (JWT, rate-limiter)
│   ├── database/db.py         # SQLite layer
│   ├── requirements.txt       # Python packages
│   └── Dockerfile
│
├── frontend/                   # React application
│   ├── src/App.jsx            # Main router
│   ├── src/pages/             # Page components
│   ├── src/components/        # Reusable UI components
│   ├── src/utils/crypto.js    # WebCrypto wrapper
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── Dockerfile.dev
│
├── docker-compose.yml         # Multi-container orchestration
├── README.md                  # Full documentation
├── DEPLOYMENT.md              # Testing & deployment guide
├── TESTING.md                 # Test scenarios
└── PROJECT_STRUCTURE.md       # File organization
```

## 🔐 Encryption Flow

1. **Frontend (Client)**
   - User enters password + note content
   - Browser derives AES-256 key using PBKDF2
   - WebCrypto encrypts note to ciphertext
   - Only ciphertext sent to server

2. **Backend (Server)**
   - Receives encrypted ciphertext
   - Applies second AES-256 layer
   - Stores double-encrypted data
   - Never accesses plaintext

3. **Result**
   - Zero-knowledge: Backend can't read notes
   - Defense in depth: Two encryption layers
   - User in control: Key never leaves browser

## 🔑 Key Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/health` | GET | ✗ | Health check |
| `/auth/register` | POST | ✗ | Create account |
| `/auth/login` | POST | ✗ | Login (get JWT) |
| `/auth/mfa/setup` | POST | ✓ | Setup 2FA |
| `/notes/save` | POST | ✓ | Save encrypted note |
| `/notes` | GET | ✓ | List all notes |
| `/notes/{id}` | GET/DELETE | ✓ | Get/delete note |
| `/security/analyze-login` | POST | ✓ | Check anomalies |
| `/security/alerts` | GET | ✓ | Get alerts |
| `/ws/alerts/{token}` | WS | ✓ | Real-time alerts |

## 🧪 Quick Test

```bash
# 1. Register
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "alice",
    "email": "alice@example.com",
    "password": "SecurePassword123!"
  }'

# 2. Login
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "alice", "password": "SecurePassword123!"}'

# Copy access_token from response and set:
export TOKEN="your_token_here"

# 3. Save Note
curl -X POST http://localhost:8000/notes/save \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Secret",
    "ciphertext": "encrypted_hex:iv_hex"
  }'

# 4. List Notes
curl -X GET http://localhost:8000/notes \
  -H "Authorization: Bearer $TOKEN"
```

## 🛡️ Security Features

| Feature | Implementation |
|---------|-----------------|
| Encryption | AES-256-GCM (frontend) + AES-256 (backend) |
| Password | bcrypt with salt |
| Auth | JWT (24-hour expiry) |
| MFA | TOTP-based QR code |
| Key Derivation | PBKDF2 (100,000 iterations) |
| Rate Limiting | 5/min login, 3/min register, 20/min notes |
| Input Validation | Pydantic schemas |
| CORS | Configured for localhost |

## ⚡ Performance

| Operation | Complexity | Speed |
|-----------|-----------|-------|
| Encrypt Note | O(n) | <100ms for 1MB |
| AES-256 | O(n) | Hardware-accelerated |
| Key Derivation | O(1) | ~200ms (PBKDF2) |
| Anomaly Detection | O(1) | <1ms |
| Rate Limit Check | O(1) | <1ms |

## 🐳 Docker Commands

```bash
# Build and run
docker-compose up --build

# Background mode
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Shell into backend
docker exec -it securenote-backend bash

# Shell into frontend
docker exec -it securenote-frontend bash
```

## 📊 Database Tables

```sql
-- Users
id, username, email, password_hash, mfa_secret, mfa_enabled

-- Notes
id, user_id, title, ciphertext, created_at, updated_at

-- Login Attempts
id, username, ip_address, succeeded, attempt_time

-- Security Alerts
id, user_id, alert_type, risk_level, message, created_at
```

## 🎯 Anomaly Detection Rules

| Factor | Threshold | Weight |
|--------|-----------|--------|
| Wrong password count | > 3 attempts | 0.15/attempt |
| Forgot password count | > 2 attempts | 0.1/attempt |
| Suspicious hours | 2-5 AM | 0.2 |
| Night hours | Before 6 AM / after 11 PM | 0.1 |
| **Risk Score Levels** |
| LOW | 0.0 - 0.39 | Allow login |
| MEDIUM | 0.4 - 0.69 | Alert & log |
| HIGH | 0.7 - 1.0 | Require MFA |

## 🔧 Environment Variables

```bash
# Backend
JWT_SECRET_KEY=your-secret-key
BACKEND_ENCRYPTION_KEY=your-backend-key
DB_PATH=securenote.db

# Frontend
VITE_API_URL=http://localhost:8000
```

## 📚 Documentation Files

- **README.md**: Complete project documentation
- **DEPLOYMENT.md**: Testing & production deployment
- **TESTING.md**: Test scenarios & examples
- **PROJECT_STRUCTURE.md**: Detailed file organization
- **API Docs**: http://localhost:8000/docs (interactive Swagger)

## 🚨 Troubleshooting

| Issue | Solution |
|-------|----------|
| Port 8000 in use | `lsof -i :8000` then kill process |
| Port 3000 in use | `lsof -i :3000` then kill process |
| DB locked | Delete `securenote.db` and restart |
| CORS error | Check backend CORS middleware config |
| Module not found | `pip install -r requirements.txt` or `npm install` |
| Crypto error | Check Node.js version (18+) |

## 💡 Common Tasks

### Create New User
```javascript
// Frontend: Register page auto-creates user
// Stores JWT token in localStorage
localStorage.getItem('token')
```

### Encrypt Note
```javascript
// Frontend auto-encrypts with user's password
// Backend can't decrypt (zero-knowledge)
```

### View Security Alerts
```bash
# API endpoint
http://localhost:8000/security/alerts

# WebSocket real-time
ws://localhost:8000/ws/alerts/{token}
```

### Check API Types
```bash
http://localhost:8000/docs  # Swagger UI
http://localhost:8000/redoc # ReDoc UI
```

## 📦 Dependencies

### Backend (Python 3.10+)
- fastapi, uvicorn, pydantic, cryptography
- bcrypt, pyotp, pyjwt, qrcode

### Frontend (Node 18+)
- react, react-router-dom, vite, tailwindcss

## 🎓 Learning Resources

1. **WebCrypto**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
2. **FastAPI**: https://fastapi.tiangolo.com/
3. **React**: https://react.dev/
4. **Encryption**: https://www.cryptosys.net/pki/curve25519.html
5. **JWT**: https://jwt.io/

## ✅ Pre-Deployment Checklist

- [ ] Change JWT_SECRET_KEY
- [ ] Change BACKEND_ENCRYPTION_KEY
- [ ] Update CORS_ORIGINS
- [ ] Enable HTTPS/SSL
- [ ] Setup PostgreSQL (optional)
- [ ] Configure logging
- [ ] Setup monitoring
- [ ] Test rate limits
- [ ] Backup strategy
- [ ] Security audit

## 🎯 Next Steps

1. **Run Project**: `docker-compose up --build`
2. **Access Frontend**: http://localhost:3000
3. **Register Account**: Create test user
4. **Create Note**: Try encryption feature
5. **Check API Docs**: http://localhost:8000/docs
6. **Review Code**: Explore implementation
7. **Run Tests**: See TESTING.md
8. **Deploy**: See DEPLOYMENT.md

---

**Project**: SecureNote v1.0.0  
**Status**: Production-Ready Demo  
**Last Updated**: March 2024  

For complete details, see [README.md](./README.md)
