# SecureNote

SecureNote is a cybersecurity-focused note platform that combines encrypted note workflows with threat monitoring, anomaly scoring, and real-time alerts.

## Overview

SecureNote provides:

- Encrypted note payload storage (ciphertext-only APIs)
- JWT-based authentication with bcrypt passwords
- TOTP MFA support (pyotp)
- Rule/model-based risk analysis and fallback handlers
- WebSocket security alert stream
- Demo endpoints for presentation
- Docker Compose deployment for frontend, backend, and db services

## High-Level Architecture

```text
Frontend (React + Vite)
  -> Calls backend REST APIs for auth, notes, security
  -> Uses WebCrypto AES-256-GCM for client-side encryption/decryption
  -> Connects to WebSocket for live security status

Backend (FastAPI)
  -> Auth: register/login/JWT/MFA
  -> Notes: save/list encrypted data
  -> Security: anomaly analysis, decisions, alerts
  -> WebSocket: broadcast threat events
  -> Fallback handlers for DB/WS/AI failures

Data Services
  -> SQLite data file used by current runtime path
  -> PostgreSQL container included in compose as deployment dependency service
```

## System Architecture

### Request and Security Flow

1. User opens frontend and authenticates through `/auth/login`.
2. Backend validates credentials, creates JWT, and returns bearer token.
3. Frontend uses token for protected APIs (`/notes/*`, `/security/*`).
4. For notes, frontend encrypts title/body first, then sends ciphertext only.
5. Backend stores encrypted fields and never requires plaintext note content.
6. Security analysis endpoints evaluate risk from login/activity signals.
7. WebSocket stream (`/ws/security`) pushes live threat events to dashboard.
8. Fallback handlers keep the system safe when DB, WS, or model paths fail.

### Runtime Components

- Frontend runtime: React SPA with route-based pages and WebCrypto utilities.
- Backend runtime: FastAPI routers for auth, notes, security, demo, and websockets.
- Detection runtime: model-based scoring plus deterministic fallback rules.
- Deployment runtime: Docker Compose orchestration for frontend, backend, db.

## Project Structure and Why Each File Exists

### Backend Program Files

- `backend/app/main.py`: Entry point that creates the FastAPI app and wires middleware/routers so the whole API runs from one boot file.
- `backend/app/api/auth.py`: Implements registration, login, and MFA endpoints so identity and session control are centralized.
- `backend/app/api/notes.py`: Handles encrypted note create/read/delete APIs so note data remains ciphertext in transport and storage.
- `backend/app/api/security.py`: Exposes security analysis and alert endpoints so threat decisions are available to UI and automation.
- `backend/app/api/ws.py`: Provides websocket endpoint for live security events so dashboards receive real-time risk updates.
- `backend/app/api/demo.py`: Provides presentation-safe mock endpoints so demos can run without real user data.
- `backend/app/models/user.py`: Defines user ORM/Pydantic models so auth and persistence share consistent user schema.
- `backend/app/models/note.py`: Defines note ORM/Pydantic models so encrypted note payload shape is enforced across layers.
- `backend/app/security/auth_utils.py`: Encapsulates JWT and password helpers so auth cryptography logic is reusable and testable.
- `backend/app/security/encryption.py`: Implements AES-256-GCM backend utilities so secure logging/fallback encryption is available.
- `backend/app/security/mfa.py`: Implements pyotp-based MFA code generation/verification so second-factor validation is standardized.
- `backend/app/security/jwt_middleware.py`: Provides reusable JWT middleware/user extraction so protected routes can share one auth enforcement pattern.
- `backend/app/services/model.py`: Contains Isolation Forest-style anomaly model so risk scoring can be data-driven.
- `backend/app/services/fallback.py`: Contains deterministic risk rules so security decisions still work when model paths degrade.
- `backend/app/services/feature_extractor.py`: Maps event payloads to ML feature vectors so model inputs stay consistent.
- `backend/app/services/decision.py`: Converts anomaly outputs into risk/action outcomes so downstream responses are predictable.
- `backend/app/services/fallback_handlers.py`: Wraps DB/WS/AI operations with safe defaults so reliability is preserved under failure conditions.
- `backend/database/db.py`: Defines async SQLAlchemy engine/session setup so database access is managed through one shared configuration.
- `backend/requirements.txt`: Pins backend dependencies so builds and runtime behavior stay reproducible.
- `backend/Dockerfile`: Builds backend container image so API can run consistently across environments.

### Frontend Program Files

- `frontend/src/App.jsx`: Defines top-level client routing so page navigation is deterministic.
- `frontend/src/pages/Landing.jsx`: Presents product entry UI so users can start auth flow.
- `frontend/src/pages/Login.jsx`: Handles credential submission and in-memory token storage so session handling is client-side and ephemeral.
- `frontend/src/pages/Dashboard.jsx`: Displays encrypted notes and live threat status so users can monitor and interact with secure data.
- `frontend/src/pages/Editor.jsx`: Encrypts note fields before save so plaintext never needs to leave the browser.
- `frontend/src/crypto/crypto.js`: Implements WebCrypto key derivation/encrypt/decrypt so frontend cryptography is isolated and reusable.
- `frontend/index.html`: Hosts SPA mount point so Vite/React app can bootstrap in browser.
- `frontend/package.json`: Declares frontend scripts and dependencies so development/build workflows are standardized.
- `frontend/Dockerfile.dev`: Builds frontend dev container so React app can run in compose.
- `frontend/vite.config.js`: Configures dev server/build defaults so local frontend runtime is predictable.

### Deployment

- `docker-compose.yml`: Orchestrates frontend, backend, and db services so `docker-compose up` boots the full demo stack.
- `README.md`: Documents architecture, setup, and demo flow so onboarding and presentation are repeatable.

## Security and Reliability Highlights

- No plaintext note storage in notes APIs
- AES-256-GCM utilities on frontend and backend
- JWT signature verification and protected routes
- Rate limiting on sensitive auth routes
- Live threat status updates via WebSocket
- Failure simulation and safe degradation:
  - DB down fallback to safe defaults
  - WebSocket disconnect-safe send handling
  - AI model failure fallback to rule-based detection

## Key API Surface

Authentication:

- POST /auth/register
- POST /auth/login
- POST /auth/mfa

Notes:

- POST /notes/save
- GET /notes/list

Security:

- POST /security/analyze-login
- GET /security/alerts

WebSocket:

- WS /ws/security

Demo:

- GET /demo/threat
- GET /demo/notes

## Deployment (Final)

### Ports

- Frontend: 3000
- Backend: 8000

### One Command Run

From project root:

```bash
docker-compose up --build
```

This starts:

- frontend at <http://localhost:3000>
- backend at <http://localhost:8000>
- db service (PostgreSQL) with health checks

Stop stack:

```bash
docker-compose down
```

Stop and remove volumes:

```bash
docker-compose down -v
```

## Service Details

### Backend

- Container: securenote-backend
- Command: uvicorn app.main:app --host 0.0.0.0 --port 8000
- Health endpoint: GET /health

### Frontend

- Container: securenote-frontend
- Vite server bound to 0.0.0.0 on port 3000
- Uses `VITE_API_BASE_URL=http://localhost:8000`

### DB

- Container: securenote-db
- PostgreSQL 15 image
- Used as deployment dependency service in compose

## Quick Verification

Backend health:

```bash
curl http://localhost:8000/health
```

Expected:

```json
{
  "status": "ok",
  "service": "SecureNote",
  "version": "1.0.0"
}
```

Open frontend:

- <http://localhost:3000>

## Demo Steps

### 1. Open app and docs

- Frontend: <http://localhost:3000>
- Backend docs: <http://localhost:8000/docs>

### 2. Demo endpoints

Threat payload:

```bash
curl http://localhost:8000/demo/threat
```

Notes payload:

```bash
curl http://localhost:8000/demo/notes
```

### 3. WebSocket live status demo

Connect to:

```text
ws://localhost:8000/ws/security
```

Message format:

```json
{
  "event": "threat_detected",
  "risk": "HIGH"
}
```

### 4. Auth + notes demo (optional)

Register:

```bash
curl -X POST http://localhost:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","email":"demo@example.com","password":"demo123"}'
```

Login:

```bash
curl -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"demo123"}'
```

Save encrypted note payload:

```bash
curl -X POST http://localhost:8000/notes/save \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"title_cipher":"BASE64_TITLE","body_cipher":"BASE64_BODY"}'
```

## Troubleshooting

Frontend logs:

```bash
docker-compose logs frontend
```

Backend logs:

```bash
docker-compose logs backend
```

Restart cleanly:

```bash
docker-compose down -v
docker-compose up --build
```
