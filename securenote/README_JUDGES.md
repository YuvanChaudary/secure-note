# SecureNote - Judge Evaluation README

## 1. Project Summary
SecureNote is a full-stack secure note-taking system with:
- Client-side encryption (zero-knowledge style note storage)
- JWT authentication + MFA capabilities
- Security anomaly analysis with fallback logic
- Real-time security alerts via WebSocket

The backend stores encrypted note ciphertext and never needs note plaintext.

## 2. Tech Stack
### Frontend
- React 18
- Vite 5
- React Router
- Tailwind CSS
- Native WebCrypto API (PBKDF2 + AES-GCM)

### Backend
- FastAPI
- Uvicorn
- SQLAlchemy (async session)
- SQLite (current runtime via DB_PATH)
- Pydantic
- bcrypt + JWT + pyotp

### Containerization
- Docker + Docker Compose

## 3. Project Structure (What Each Major Program Does)

```
securenote/
  backend/
    app/main.py                # FastAPI app bootstrap, middleware, routers, health endpoint
    app/api/auth.py            # register/login/MFA/forgot-password/auth flows
    app/api/notes.py           # ciphertext note CRUD endpoints
    app/api/security.py        # anomaly/security alert APIs
    app/api/websocket.py       # real-time alert websocket endpoint + broadcast
    app/services/              # anomaly, decisions, fallback handlers, model helpers
    app/security/              # JWT/password/MFA utilities
    app/utils/email_utils.py   # Gmail SMTP + mock email output
    database/db.py             # DB init + user/login/alerts/key persistence functions
    requirements.txt
    Dockerfile

  frontend/
    src/App.jsx                # route map for all pages
    src/pages/                 # page-level screens
    src/crypto/crypto.js       # PBKDF2 key derivation + AES-GCM encrypt/decrypt
    package.json
    Dockerfile.dev

  docker-compose.yml
  start-app.bat
  README.md
```

## 4. Frontend Pages and Usage
Routes configured in `src/App.jsx`:
- `/` -> Landing
- `/register` -> Register user
- `/login` -> Login
- `/forgot-password` -> Recovery flow
- `/dashboard` -> Analytics dashboard
- `/notes` -> Notes list page
- `/editor` and `/editor/:id` -> Create/edit encrypted note
- `/profile` -> User profile
- `/security` -> Security alerts/status
- `/activity` -> User activity view

User flow:
1. Register account
2. Login to receive token + key materials
3. Create/edit note in Editor
4. Frontend encrypts note content before API call
5. Backend stores only ciphertext
6. On read, ciphertext is returned and decrypted in browser

## 5. Backend Frameworks and API Modules
FastAPI app entry (`app/main.py`) includes routers:
- auth router
- notes router
- security router
- websocket router
- demo/ws routers

Security middlewares:
- CORS
- Rate limiting middleware
- Security headers middleware

Key API groups:
- Auth: register/login/MFA/password recovery/change password
- Notes: save/list/get/update/delete encrypted note payloads
- Security: analyze login behavior, fetch alerts
- WebSocket: push security alerts to connected clients

## 6. How Encryption Works (with PBKDF2)
### Frontend cryptography
- `deriveKey(password, salt)` uses PBKDF2 (100000 iterations, SHA-256)
- `encrypt(text, key)` uses AES-GCM with 12-byte IV
- `decrypt(ciphertext, key)` reverses AES-GCM

### Backend key architecture
In `auth.py` register flow:
1. Backend generates per-user salt
2. KEK is derived from password using PBKDF2
3. Random DEK is generated
4. DEK is encrypted with KEK (AES-GCM)
5. Encrypted DEK is stored in `user_keys` table

On login:
- backend returns `encrypted_master_key` + `salt`
- frontend derives KEK from user password and decrypts DEK for note operations

This supports decrypt/edit from same or other systems after login.

## 7. Email Method (How Mail is Sent)
Implemented in `backend/app/utils/email_utils.py`:
- Uses Python `smtplib` with Gmail SMTP (`smtp.gmail.com`, port 587, STARTTLS)
- Credentials read from env variables:
  - `SMTP_EMAIL`
  - `SMTP_PASSWORD`
- If env vars are missing, system prints a mock email (safe fallback for local/demo)

Current mail use cases:
- Failed login security alert mail
- Password recovery code mail

## 8. Features List (Judge-Facing)
- Zero-knowledge style encrypted notes (ciphertext APIs)
- JWT auth + rate-limited auth endpoints
- MFA endpoints (setup + verify)
- Password recovery (security answer + code)
- Login attempt tracking and security alerts
- Rule/model-backed anomaly analysis
- WebSocket real-time alert broadcasting
- Failure-safe fallback handlers for DB/WS/AI paths
- Dockerized deployment for backend + frontend

## 9. Modularity and Scalability Design
### Modularity
- `api/` layer: route handlers only
- `services/` layer: business/security logic
- `security/` layer: auth + crypto helpers
- `database/` layer: DB operations and schema initialization
- `utils/` layer: cross-cutting helpers (email/rate limit)

This separation enables easier testing, maintenance, and future refactoring.

### Scalability Notes
Current state:
- SQLite is suitable for prototype/single-node workloads
- In-memory maps (rate limit/recovery codes/ws sessions) are single-instance scope

Scale-up path:
- Switch DB to PostgreSQL for concurrent multi-node workloads
- Move in-memory rate limit/recovery/session state to Redis
- Run multiple FastAPI instances behind reverse proxy/load balancer
- Add message broker/pub-sub for cross-instance WebSocket fan-out

## 10. Time and Space Complexity (Key Operations)
- Password hash/verify (bcrypt): O(1) with fixed work factor
- JWT create/verify: O(1)
- PBKDF2 key derivation: O(iterations) with fixed iterations (treated as bounded O(1) per request)
- AES-GCM encrypt/decrypt note payload: O(n), where n is note size
- Save one note row: O(1)
- List notes for user: O(n) for n notes returned
- Security rule analysis in `anomaly.py`: O(1) time, O(1) space
- Alert retrieval with limit L: O(L)

## 11. Requirements
### Runtime Requirements
- Docker Desktop (recommended)
- or Python 3.10+ and Node.js 18+

### Backend Python dependencies
From `backend/requirements.txt`:
- fastapi
- uvicorn[standard]
- pydantic
- python-jose[cryptography]
- PyJWT
- bcrypt
- cryptography
- pyotp
- websockets
- python-dotenv
- slowapi
- sqlalchemy
- aiosqlite
- httpx
- python-multipart
- email-validator
- qrcode[pil]

### Frontend dependencies
From `frontend/package.json`:
- react
- react-dom
- react-router-dom
- axios
- vite
- @vitejs/plugin-react
- tailwindcss
- postcss
- autoprefixer

## 12. How to Run (Docker)
From project root:

```bat
cd /d "e:\hire 4 thon\securenote"
docker compose up -d --build --remove-orphans
```

Open:
- Frontend: http://localhost:3000
- Backend docs: http://localhost:8000/docs

Stop:

```bat
docker compose down
```

## 13. Representative Code Snippets

### A) Backend startup and router wiring (FastAPI)
```python
app = FastAPI(title="SecureNote API")
app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(security.router)
app.include_router(websocket.router)
```

### B) Frontend PBKDF2 key derivation
```javascript
return crypto.subtle.deriveKey(
  {
    name: "PBKDF2",
    salt: saltBytes,
    iterations: 100000,
    hash: "SHA-256",
  },
  keyMaterial,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt", "decrypt"]
);
```

### C) Backend security email send (Gmail SMTP)
```python
server = smtplib.SMTP('smtp.gmail.com', 587)
server.starttls()
server.login(SMTP_EMAIL, SMTP_PASSWORD)
server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
```

### D) Ciphertext-only note persistence
```python
note = Note(user_id=user_id, title_cipher=title_cipher, body_cipher=body_cipher)
session.add(note)
await session.commit()
```

## 14. Judge Evaluation Highlights
- Demonstrates secure-by-design architecture (ciphertext storage + key separation)
- Clear layered modularity for maintainability
- Includes resilience mechanisms (fallback handlers)
- Provides real-time capabilities (WebSocket alerting)
- Production-ready deployment path via Docker
