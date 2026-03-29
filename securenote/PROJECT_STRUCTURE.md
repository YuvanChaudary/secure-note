# SecureNote - Complete Project Structure

Generated: 2024
Project Type: Production-Grade Full-Stack Zero-Knowledge Encryption System

## Directory Tree

```
securenote/
│
├── backend/                              # FastAPI Backend Service
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                       # FastAPI application entry point
│   │   │   └── CORS, middleware setup, health endpoint, router includes
│   │   │
│   │   ├── api/                          # API route handlers
│   │   │   ├── __init__.py
│   │   │   ├── auth.py                   # Authentication routes
│   │   │   │   └── POST /auth/register, /auth/login, /auth/mfa-verify
│   │   │   ├── notes.py                  # Note management routes
│   │   │   │   └── POST /notes/save, GET /notes, GET /notes/{id}, DELETE /notes/{id}
│   │   │   ├── security.py               # Security & anomaly analysis routes
│   │   │   │   └── POST /security/analyze-login, GET /security/alerts
│   │   │   └── websocket.py              # Real-time WebSocket alerts
│   │   │       └── WS /ws/alerts/{token}
│   │   │
│   │   ├── services/                     # Business logic layer
│   │   │   ├── __init__.py
│   │   │   ├── crypto.py                 # AES-256 encryption service (backend layer)
│   │   │   │   └── encrypt(), decrypt() with PBKDF2 key derivation
│   │   │   ├── anomaly.py                # Anomaly detection engine
│   │   │   │   ├── analyze_login(wrong_pwd, forgot_pwd, hour) → risk_level
│   │   │   │   └── O(1) rule-based system
│   │   │   ├── decision.py               # Risk decision engine
│   │   │   │   └── decide_action(risk_level) → action dict
│   │   │   └── mfa.py                    # TOTP/MFA service
│   │   │       ├── generate_mfa_secret() → QR code + secret
│   │   │       └── verify_totp(secret, token) → bool
│   │   │
│   │   ├── models/                       # Pydantic data models
│   │   │   ├── __init__.py
│   │   │   ├── user.py                   # UserRegister, UserLogin, TokenResponse
│   │   │   └── note.py                   # NoteSave, NoteResponse, NoteDelete
│   │   │
│   │   └── utils/                        # Utility functions
│   │       ├── __init__.py
│   │       ├── helpers.py                # JWT token creation/verification
│   │       │   ├── create_access_token() → JWT
│   │       │   └── verify_access_token() → payload
│   │       └── rate_limiter.py           # Rate limiting middleware
│   │           └── RateLimiter class: 5/min login, 3/min register, 20/min notes
│   │
│   ├── database/
│   │   └── db.py                         # SQLite database layer
│   │       ├── init_db() - schema initialization
│   │       ├── User CRUD operations
│   │       ├── Note CRUD operations
│   │       ├── Login attempt logging
│   │       └── Security alert management
│   │
│   ├── requirements.txt                  # Python dependencies
│   ├── Dockerfile                        # Docker image for backend
│   ├── data/                             # SQLite database (persisted)
│   │   └── securenote.db
│   └── [venv]                            # Python virtual environment (optional)
│
├── frontend/                             # React Frontend Service
│   ├── src/
│   │   ├── App.jsx                       # Main app component with routing
│   │   ├── index.js                      # React root entry point
│   │   ├── index.css                     # Global Tailwind styles
│   │   │
│   │   ├── pages/                        # Page components
│   │   │   ├── Landing.jsx               # Landing page: intro + CTA
│   │   │   ├── Login.jsx                 # Login form: username, password
│   │   │   ├── Register.jsx              # Registration form: username, email, password
│   │   │   ├── Dashboard.jsx             # Notes list + security alerts
│   │   │   └── Editor.jsx                # Note editor with client-side encryption
│   │   │
│   │   ├── components/                   # Reusable UI components
│   │   │   ├── NoteEditor.jsx            # Reusable note editing component
│   │   │   ├── NotesList.jsx             # Reusable notes list display
│   │   │   ├── SecurityPanel.jsx         # Security alerts display
│   │   │   └── MFA.jsx                   # MFA verification form
│   │   │
│   │   └── utils/
│   │       └── crypto.js                 # WebCrypto API wrapper
│   │           ├── deriveKey() - PBKDF2 key derivation
│   │           ├── encrypt() - AES-256-GCM encryption
│   │           ├── decrypt() - AES-256-GCM decryption
│   │           └── generateSalt() - Random salt generation
│   │
│   ├── index.html                        # HTML entry point
│   ├── package.json                      # NPM dependencies
│   ├── vite.config.js                    # Vite build configuration
│   ├── tailwind.config.js                # Tailwind CSS configuration
│   ├── postcss.config.js                 # PostCSS configuration
│   ├── Dockerfile.dev                    # Docker image for frontend dev
│   └── [node_modules]                    # NPM dependencies (optional)
│
├── docker-compose.yml                    # Multi-container orchestration
├── .gitignore                            # Git ignore patterns
├── .env.example                          # Environment variables template
│
├── README.md                             # Comprehensive documentation
├── DEPLOYMENT.md                         # Deployment & testing guide
├── PROJECT_STRUCTURE.md                  # This file
│
├── setup.sh                              # Linux/Mac setup script
├── setup.bat                             # Windows setup script
├── start-backend.sh                      # Linux/Mac backend starter
├── start-backend.bat                     # Windows backend starter
├── start-frontend.sh                     # Linux/Mac frontend starter
└── start-frontend.bat                    # Windows frontend starter
```

## File Descriptions

### Backend Core Files

| File | Purpose | Key Functions/Classes |
|------|---------|-----|
| `app/main.py` | FastAPI app initialization | FastAPI(), CORS, health check, router setup |
| `app/api/auth.py` | Authentication endpoints | register, login, mfa-verify |
| `app/api/notes.py` | Note management | save, get, list, delete |
| `app/api/security.py` | Security analysis | analyze-login, alerts management |
| `app/api/websocket.py` | Real-time alerts | WebSocket connection, broadcast_alert |
| `app/services/crypto.py` | Encryption layer | encrypt, decrypt, key derivation |
| `app/services/anomaly.py` | Threat detection | analyze_login, analyze_access_pattern |
| `app/services/decision.py` | Risk decisions | decide_action, should_trigger_mfa |
| `app/services/mfa.py` | MFA handling | generate_mfa_secret, verify_totp |
| `app/models/user.py` | User schemas | UserRegister, UserLogin, TokenResponse |
| `app/models/note.py` | Note schemas | NoteSave, NoteResponse |
| `app/utils/helpers.py` | JWT utilities | create_access_token, verify_access_token |
| `app/utils/rate_limiter.py` | Rate limiting | RateLimiter class, check_rate_limit |
| `database/db.py` | Database layer | SQLite operations, CRUD functions |
| `requirements.txt` | Python packages | fastapi, uvicorn, cryptography, etc |
| `Dockerfile` | Docker image | Python 3.10 + uvicorn |

### Frontend Core Files

| File | Purpose | Key Features |
|------|---------|-----|
| `src/App.jsx` | Main app router | React Router setup |
| `src/index.js` | React entry point | ReactDOM render |
| `src/index.css` | Global styles | Tailwind directives |
| `src/pages/Landing.jsx` | Home page | Intro, feature showcase |
| `src/pages/Login.jsx` | Login page | Form, API call, token storage |
| `src/pages/Register.jsx` | Registration | Form validation, API call |
| `src/pages/Dashboard.jsx` | Main dashboard | Notes list, alerts, logout |
| `src/pages/Editor.jsx` | Note editor | Encryption, API save |
| `src/components/NoteEditor.jsx` | Reusable editor | Title + content form |
| `src/components/NotesList.jsx` | Reusable list | Notes display |
| `src/components/SecurityPanel.jsx` | Alerts panel | Alert list with levels |
| `src/components/MFA.jsx` | MFA form | Token verification |
| `src/utils/crypto.js` | WebCrypto wrapper | AES-256-GCM encryption |
| `package.json` | NPM config | Dependencies, scripts |
| `vite.config.js` | Vite config | Dev server, build |
| `tailwind.config.js` | Tailwind config | Colors, theme |
| `index.html` | HTML template | Root div, script entry |

## Deployment Files

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Multi-container setup (backend + frontend) |
| `.env.example` | Environment variable template |
| `Dockerfile` (backend) | Python 3.10 FastAPI image |
| `Dockerfile.dev` (frontend) | Node.js dev server image |

## Setup & Runtime Scripts

| Script | Platform | Purpose |
|--------|----------|---------|
| `setup.sh` | Linux/Mac | Automated project initialization |
| `setup.bat` | Windows | Automated project initialization |
| `start-backend.sh` | Linux/Mac | Backend server startup |
| `start-backend.bat` | Windows | Backend server startup |
| `start-frontend.sh` | Linux/Mac | Frontend dev server startup |
| `start-frontend.bat` | Windows | Frontend dev server startup |

## Documentation Files

| File | Content |
|------|---------|
| `README.md` | Complete project documentation |
| `DEPLOYMENT.md` | Testing, deployment, troubleshooting |
| `PROJECT_STRUCTURE.md` | This file - project organization |

## Environment Variables

### Backend (.env)
```
JWT_SECRET_KEY=your-secret-key
BACKEND_ENCRYPTION_KEY=your-backend-key
DB_PATH=securenote.db
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

## Technology Stack Summary

### Backend
- **Framework**: FastAPI (async)
- **Server**: Uvicorn
- **Auth**: JWT + bcrypt + pyotp
- **Encryption**: cryptography library (AES-256)
- **Database**: SQLite (with PostgreSQL option)
- **Real-time**: WebSockets
- **Validation**: Pydantic

### Frontend
- **Framework**: React 18
- **Build**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Encryption**: WebCrypto API (native)
- **HTTP**: Fetch API

### DevOps
- **Containerization**: Docker + Docker Compose
- **Development**:  Python venv, npm

## Code Statistics

### File Counts
- **Python files**: 14 (backend)
- **JSX components**: 11 (frontend)
- **Configuration files**: 6
- **Documentation**: 3
- **Scripts**: 6
- **Total files**: 40+

### Lines of Code (Approximate)
- **Backend**: ~2000 lines
- **Frontend**: ~1000 lines
- **Total**: ~3000 production lines

## Security Considerations

1. **Encryption**: AES-256-GCM (frontend) + AES-256 (backend)
2. **Password**: bcrypt with salt
3. **MFA**: TOTP-based
4. **Tokens**: JWT (24-hour expiry)
5. **Rate Limiting**: IP-based token bucket
6. **CORS**: Configured for localhost
7. **Input Validation**: Pydantic schemas
8. **Database**: SQLite with query parameterization

## Performance Characteristics

| Operation | Time Complexity | Space Complexity |
|-----------|------------------|------------------|
| AES Encryption | O(n) | O(1) auxiliary |
| Key Derivation | O(1) | O(1) |
| Anomaly Detection | O(1) | O(1) |
| Rate Limiting | O(1) | O(n) users |
| Note Retrieval | O(k) | O(k) result set |

Where n = data size, k = result set size

## Database Schema

### Tables
- **users** (id, username, email, password_hash, mfa_secret, mfa_enabled)
- **notes** (id, user_id, title, ciphertext, created_at, updated_at)
- **login_attempts** (id, username, ip_address, succeeded, attempt_time)
- **security_alerts** (id, user_id, alert_type, risk_level, message, created_at)

## Quick Commands

```bash
# Development
docker-compose up --build

# Backend only
cd backend && uvicorn app.main:app --reload

# Frontend only
cd frontend && npm run dev

# Tests
curl http://localhost:8000/health

# Database
sqlite3 securenote.db

# Documentation
http://localhost:8000/docs
```

---

**Project**: SecureNote v1.0.0
**Generated**: March 2024
**Status**: Production-Ready Demo
**License**: MIT
