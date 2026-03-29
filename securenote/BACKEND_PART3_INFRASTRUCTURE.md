# SecureNote Backend Part 3: Infrastructure, Utilities & Real-Time Alerts

## Overview
This section covers FastAPI application initialization, email notifications, WebSocket real-time alerts, rate limiting, anomaly detection, and utility services.

---

## 1. FastAPI Application Initialization

### 1.1 Main Application Setup

**File**: [backend/app/main.py](backend/app/main.py)

```python
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api import auth, demo, notes, security, websocket, ws
from app.middleware import RateLimitingMiddleware, SecurityHeadersMiddleware
from app.utils.rate_limiter import rate_limiter
from database import db
import logging
import time

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app with metadata
app = FastAPI(
    title="SecureNote API",
    description="Zero-knowledge encrypted notes with AI threat detection",
    version="1.0.0"
)

# ========== STARTUP/SHUTDOWN EVENTS ==========

@app.on_event("startup")
async def startup_event():
    """Initialize database and log startup."""
    logger.info("=" * 60)
    logger.info("SecureNote Backend Starting")
    logger.info("=" * 60)
    logger.info("Initializing database...")
    await db.init_db()
    logger.info("Database initialized successfully")
    logger.info("FastAPI application ready")
    logger.info("=" * 60)

@app.on_event("shutdown")
async def shutdown_event():
    """Log shutdown."""
    logger.info("SecureNote Backend shutting down")

# ========== MIDDLEWARE STACK ==========

# 1. CORS Middleware (must be first, wraps everything)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",      # Frontend dev server
        "http://localhost:5173",      # Vite dev server (fallback)
        "http://127.0.0.1:3000",      # Localhost alternative
    ],
    allow_credentials=True,            # Allow cookies/auth headers
    allow_methods=["*"],               # Allow all HTTP methods
    allow_headers=["*"],               # Allow all headers
)

# 2. Rate Limiting Middleware
RATE_LIMIT_CONFIG = {
    "/auth/login": (10, 60),           # 10 per minute
    "/auth/register": (3, 60),         # 3 per minute
    "/auth/forgot-password": (5, 300), # 5 per 5 minutes
}
app.add_middleware(RateLimitingMiddleware, limits=RATE_LIMIT_CONFIG)

# 3. Security Headers Middleware (wraps all responses)
app.add_middleware(SecurityHeadersMiddleware)

# ========== REQUEST LOGGING MIDDLEWARE ==========

@app.middleware("http")
async def log_requests(request: Request, call_next):
    """
    Log all HTTP requests with timing for performance monitoring.
    
    Records:
    - Method (GET, POST, etc.)
    - Path (/auth/login, /notes/save, etc.)
    - Response status code
    - Request/response time
    """
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    
    logger.info(
        f"{request.method} {request.url.path} - "
        f"Status: {response.status_code} - Time: {process_time:.3f}s"
    )
    
    return response

# ========== CUSTOM ERROR HANDLERS ==========

@app.exception_handler(status.HTTP_429_TOO_MANY_REQUESTS)
async def rate_limit_handler(request: Request, exc: Exception):
    """Handle rate limit exceeded errors."""
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Rate limit exceeded. Try again later."}
    )

# ========== HEALTH CHECK ENDPOINT ==========

@app.get("/health", response_model=dict)
async def health_check():
    """
    Health check endpoint for Docker container orchestration.
    
    Used by docker-compose healthcheck:
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
      interval: 10s
      timeout: 5s
      retries: 3
    """
    return {
        "status": "healthy",
        "service": "SecureNote Backend",
        "version": "1.0.0"
    }

# ========== ROUTE REGISTRATION ==========

# Include API routers
app.include_router(auth.router)                # /auth endpoints
app.include_router(notes.router)               # /notes endpoints
app.include_router(security.router)            # /security endpoints
app.include_router(websocket.router)           # /ws endpoints
app.include_router(demo.router)                # /demo endpoints (test data)

# ========== ROOT ENDPOINT ==========

@app.get("/", response_model=dict)
async def root():
    """API root information."""
    return {
        "message": "SecureNote API",
        "version": "1.0.0",
        "endpoints": {
            "auth": "/auth",
            "notes": "/notes",
            "security": "/security",
            "websocket": "/ws"
        },
        "docs": "/docs"
    }
```

### 1.2 Application Architecture

```
FastAPI App
├── Middleware Stack (last added = first executed)
│   ├── RequestLogging (records timing & method)
│   ├── SecurityHeaders (adds HSTS, X-Content-Type-Options, etc.)
│   ├── RateLimiting (enforces /auth rate limits)
│   └── CORS (allows frontend origin)
│
├── Event Handlers
│   ├── @startup → init_db()
│   └── @shutdown → log shutdown
│
├── Error Handlers
│   ├── 429 Too Many Requests → rate_limit_handler()
│   └── 500+ Server Errors → (FastAPI default)
│
└── Routes (Routers)
    ├── /auth/register, /login, /mfa/verify
    ├── /notes/save, /list, /{id}, /{id} (PUT/DELETE)
    ├── /security/analyze-login
    ├── /ws (WebSocket)
    └── /health (Docker healthcheck)
```

---

## 2. Email Notification System

### 2.1 Email Utilities

**File**: [backend/app/utils/email_utils.py](backend/app/utils/email_utils.py)

```python
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# Read SMTP credentials from environment variables
SMTP_EMAIL = os.getenv("SMTP_EMAIL", "")          # Sender email (Gmail)
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")    # App-specific password

def send_security_alert_email(to_email: str, username: str, ip_address: str):
    """
    Send security alert for failed login attempt.
    
    Example alert:
    Subject: Security Alert: Failed Login Attempt
    Body: "Hello username, we detected a failed login attempt from IP X"
    """
    subject = "Security Alert: Failed Login Attempt"
    body = f"""Hello {username},

We detected a failed login attempt to your SecureNote account from IP: {ip_address}.

If this was not you, please consider resetting your password by choosing 
'Forgot Password' on the login page.

Best regards,
SecureNote Team"""
    
    _send_email(to_email, subject, body)

def send_recovery_code_email(to_email: str, code: str):
    """
    Send password recovery code via email.
    
    Example code: "123456" (6-digit code, valid for 10 minutes)
    """
    subject = "SecureNote: Password Recovery Code"
    body = f"""Hello,

Your 6-digit password recovery code is: {code}

This code will expire in 10 minutes.

Do not share this code with anyone.

Best regards,
SecureNote Team"""
    
    _send_email(to_email, subject, body)

def send_mfa_enabled_email(to_email: str, username: str):
    """Send confirmation when MFA is enabled."""
    subject = "SecureNote: Multi-Factor Authentication Enabled"
    body = f"""Hello {username},

Multi-Factor Authentication has been enabled on your account.

You will now be required to enter a 6-digit code from your authenticator app 
when you log in.

If you did not enable MFA, please reset your password immediately.

Best regards,
SecureNote Team"""
    
    _send_email(to_email, subject, body)

def _send_email(to_email: str, subject: str, body: str):
    """
    Internal email sending function using Gmail SMTP.
    
    Requires:
    - SMTP_EMAIL: Gmail address (e.g., "your-email@gmail.com")
    - SMTP_PASSWORD: 16-char app-specific password (not regular Gmail password)
    
    Setup:
    1. Enable 2FA on Gmail account
    2. Generate app-specific password at https://myaccount.google.com/apppasswords
    3. Export SMTP_PASSWORD="<16-char-password>"
    """
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        # Fallback: print to console (for development without Gmail configured)
        print(f"\n[MOCK EMAIL]")
        print(f"To: {to_email}")
        print(f"Subject: {subject}")
        print(f"Body:\n{body}")
        print(f"\n(Set SMTP_EMAIL and SMTP_PASSWORD environment variables to send real emails)\n")
        return

    try:
        # Create MIME message
        msg = MIMEMultipart()
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(body, 'plain'))

        # Connect to Gmail SMTP server
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()                            # Encrypt connection
        server.login(SMTP_EMAIL, SMTP_PASSWORD)      # Authenticate
        
        # Send email
        text = msg.as_string()
        server.sendmail(SMTP_EMAIL, to_email, text)
        server.quit()
        
        print(f"[EMAIL SUCCESS] Sent to {to_email}")
    except Exception as e:
        print(f"[EMAIL ERROR] Failed to send email to {to_email}. Error: {e}")
```

### 2.2 Configuration for Docker

**File**: [docker-compose.yml](docker-compose.yml)

```yaml
services:
  backend:
    environment:
      - SMTP_EMAIL=your-email@gmail.com
      - SMTP_PASSWORD=<16-char-app-specific-password>
      - JWT_SECRET_KEY=<generate-with-openssl-rand-hex-32>
```

**Setup Gmail for Email Sending**:
1. Enable 2-Factor Authentication on Gmail
2. Go to https://myaccount.google.com/apppasswords
3. Generate app-specific password (16 characters)
4. Export as `SMTP_PASSWORD` to Docker container

---

## 3. WebSocket Real-Time Security Alerts

### 3.1 WebSocket Connection & Broadcasting

**File**: [backend/app/api/websocket.py](backend/app/api/websocket.py)

```python
from fastapi import APIRouter, WebSocket, status
from app.security.auth_utils import get_user_from_token
import asyncio
import json

router = APIRouter(prefix="", tags=["websocket"])

# Global connection manager for broadcasting alerts
class ConnectionManager:
    def __init__(self):
        # {user_id: [WebSocket1, WebSocket2, ...]}
        self.active_connections: dict[int, list[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int):
        """Register new WebSocket connection for user."""
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
    
    def disconnect(self, websocket: WebSocket, user_id: int):
        """Unregister WebSocket connection."""
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
    
    async def broadcast_to_user(self, user_id: int, message: dict):
        """Send alert to all open connections for user."""
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    print(f"Error sending WebSocket message: {e}")

manager = ConnectionManager()

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = None):
    """
    WebSocket endpoint for real-time security alerts.
    
    Frontend usage:
    const ws = new WebSocket("ws://localhost:8000/ws?token=" + token);
    ws.onmessage = (event) => {
        const alert = JSON.parse(event.data);
        console.log("Alert:", alert);
    };
    
    Alert format:
    {
        "type": "failed_login",
        "severity": "high",
        "message": "Failed login from IP 192.168.1.1",
        "timestamp": "2024-01-15T10:30:00"
    }
    """
    if not token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    # Extract user_id from JWT token
    user_info = get_user_from_token(token)
    if not user_info:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    
    user_id = user_info[0]
    
    # Register connection
    await manager.connect(websocket, user_id)
    print(f"[WS] User {user_id} connected. Active connections: {len(manager.active_connections.get(user_id, []))}")
    
    try:
        while True:
            # Keep connection alive (receive heartbeat or close signal)
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except Exception as e:
        print(f"[WS] Error: {e}")
    finally:
        manager.disconnect(websocket, user_id)
        print(f"[WS] User {user_id} disconnected")

async def broadcast_alert(user_id: int, alert_type: str, severity: str, message: str):
    """
    Broadcast security alert to all user connections.
    
    Called from security.py when anomaly detected.
    
    Usage:
    from app.api.websocket import broadcast_alert
    await broadcast_alert(
        user_id=123,
        alert_type="failed_login",
        severity="high",
        message="Failed login attempt from IP 192.168.1.1"
    )
    """
    from datetime import datetime
    
    alert = {
        "type": alert_type,
        "severity": severity,
        "message": message,
        "timestamp": datetime.utcnow().isoformat()
    }
    
    await manager.broadcast_to_user(user_id, alert)
    print(f"[ALERT] Broadcast to user {user_id}: {message}")
```

### 3.2 Frontend WebSocket Integration

**File**: [frontend/src/components/SecurityPanel.jsx](frontend/src/components/SecurityPanel.jsx)

```jsx
import React, { useEffect, useState } from "react";

function SecurityPanel() {
  const [alerts, setAlerts] = useState([]);
  const token = sessionStorage.getItem("token");

  useEffect(() => {
    // Establish WebSocket connection
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//localhost:8000/ws?token=${token}`);

    ws.onopen = () => {
      console.log("WebSocket connected");
      ws.send("ping");  // Heartbeat
    };

    ws.onmessage = (event) => {
      const alert = JSON.parse(event.data);
      setAlerts((prev) => [alert, ...prev].slice(0, 10));  // Keep last 10 alerts
      
      // Show alert in UI
      console.warn(`🚨 Security Alert: ${alert.message}`);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      ws.close();
    };
  }, [token]);

  return (
    <div className="security-alerts">
      <h3>Live Security Alerts</h3>
      {alerts.length === 0 ? (
        <p>No alerts</p>
      ) : (
        <ul>
          {alerts.map((alert, i) => (
            <li key={i} className={`alert-${alert.severity}`}>
              <strong>{alert.type}:</strong> {alert.message}
              <time>{new Date(alert.timestamp).toLocaleTimeString()}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SecurityPanel;
```

---

## 4. Anomaly Detection & AI Threat Analysis

### 4.1 Anomaly Detection Service

**File**: [backend/app/services/anomaly.py](backend/app/services/anomaly.py)

```python
"""
Rule-based anomaly detection for login attempts.

Analyzes:
- Multiple failed login attempts (brute-force indicator)
- Unusual login times (e.g., 3 AM when user usually logs in at 9 AM)
- Rapid password reset requests
"""

def analyze_access_pattern(event: dict) -> dict:
    """
    Analyze login event for anomalies.
    
    Event structure:
    {
        "wrong_password_count": int,        # Failed attempts in last hour
        "forgot_password_count": int,       # Password resets in last 24h
        "hour": int,                        # Hour of day (0-23)
    }
    
    Returns:
    {
        "is_anomaly": bool,
        "risk_level": "low" | "medium" | "high" | "critical",
        "reasons": [list of violation descriptions],
        "confidence": float (0.0-1.0)
    }
    """
    risk_score = 0.0
    reasons = []
    
    # Rule 1: Multiple failed password attempts
    if event.get("wrong_password_count", 0) > 3:
        risk_score += 0.4
        reasons.append(f"Multiple failed attempts: {event['wrong_password_count']}")
    
    # Rule 2: Unusual login time (off-hours)
    hour = event.get("hour", 12)
    if hour < 6 or hour > 23:  # Outside 6 AM - 11 PM
        risk_score += 0.3
        reasons.append(f"Unusual login time: {hour}:00 (off-hours)")
    
    # Rule 3: Too many password reset requests
    if event.get("forgot_password_count", 0) > 2:
        risk_score += 0.3
        reasons.append(f"Multiple password resets: {event['forgot_password_count']}")
    
    # Determine risk level
    if risk_score >= 0.8:
        risk_level = "critical"
    elif risk_score >= 0.6:
        risk_level = "high"
    elif risk_score >= 0.4:
        risk_level = "medium"
    else:
        risk_level = "low"
    
    is_anomaly = risk_score > 0.3
    
    return {
        "is_anomaly": is_anomaly,
        "risk_level": risk_level,
        "reasons": reasons,
        "confidence": risk_score
    }
```

### 4.2 Decision & Action Engine

**File**: [backend/app/services/decision.py](backend/app/services/decision.py)

```python
"""
Determine response action based on threat level.
"""

def decide_action(risk_level: str) -> dict:
    """
    Decide what security action to take.
    
    Returns:
    {
        "should_require_mfa": bool,
        "should_send_alert": bool,
        "should_block_login": bool,
        "recommendation": str
    }
    """
    actions = {
        "critical": {
            "should_require_mfa": True,
            "should_send_alert": True,
            "should_block_login": True,
            "recommendation": "Block login and send alert"
        },
        "high": {
            "should_require_mfa": True,
            "should_send_alert": True,
            "should_block_login": False,
            "recommendation": "Require MFA and send alert"
        },
        "medium": {
            "should_require_mfa": True,
            "should_send_alert": True,
            "should_block_login": False,
            "recommendation": "Recommend MFA, send alert"
        },
        "low": {
            "should_require_mfa": False,
            "should_send_alert": False,
            "should_block_login": False,
            "recommendation": "Normal login"
        }
    }
    
    return actions.get(risk_level, actions["low"])

def should_trigger_mfa(risk_level: str) -> bool:
    """Helper: should enforce MFA?"""
    return risk_level in ["high", "critical"]
```

### 4.3 Fallback Handlers (when AI model fails)

**File**: [backend/app/services/fallback_handlers.py](backend/app/services/fallback_handlers.py)

```python
"""
Graceful fallback handlers when ML models or services fail.
"""

from app.services.anomaly import analyze_access_pattern
from database import db
import logging

logger = logging.getLogger(__name__)

def safe_ai_analyze(event: dict) -> dict:
    """
    Safely analyze event, with fallback to rule-based if AI model fails.
    
    Tries AI model first, falls back to rule-based rules on error.
    """
    try:
        # Try AI model (in production, call ML service here)
        # result = call_ml_service(event)
        # return result
        
        # Fallback: use rule-based analysis
        return analyze_access_pattern(event)
    except Exception as e:
        logger.error(f"AI analysis failed: {e}. Using rule-based fallback.")
        # Default to conservative: assume anomaly if we can't analyze
        return {
            "is_anomaly": True,
            "risk_level": "medium",
            "reasons": ["Analysis service error, defaulting to caution"],
            "confidence": 0.5
        }

def safe_db_call(db_func, *args, **kwargs) -> bool:
    """
    Safely execute database operation, return False on error.
    
    Usage:
    success = safe_db_call(lambda: db.create_security_alert(...))
    """
    try:
        db_func(*args, **kwargs)
        return True
    except Exception as e:
        logger.error(f"Database call failed: {e}")
        return False
```

---

## 5. Rate Limiting Service

### 5.1 Rate Limiter Utility

**File**: [backend/app/utils/rate_limiter.py](backend/app/utils/rate_limiter.py)

```python
"""
In-memory rate limiter for API endpoints.

Tracks request counts per (IP, endpoint) tuple with time windows.
"""

from collections import defaultdict
from datetime import datetime, timedelta

# In-memory request tracking
# Key format: "ip_address:endpoint_path"
# Value: list of timestamps
request_history = defaultdict(list)

def check_rate_limit(endpoint: str, client_ip: str, limit: int = 10, window: int = 60) -> bool:
    """
    Check if request should be allowed under rate limit.
    
    Returns:
    - True: Request allowed
    - False: Rate limit exceeded
    
    Defaults: 10 requests per 60 seconds
    
    Usage:
    if not check_rate_limit("/auth/login", client_ip):
        raise HTTPException(429, "Too many requests")
    """
    key = f"{client_ip}:{endpoint}"
    now = datetime.utcnow()
    cutoff = now - timedelta(seconds=window)
    
    # Remove timestamps outside the time window
    request_history[key] = [
        ts for ts in request_history[key]
        if ts > cutoff
    ]
    
    # Check if limit exceeded
    if len(request_history[key]) >= limit:
        return False
    
    # Record this request
    request_history[key].append(now)
    return True

def get_request_count(endpoint: str, client_ip: str, window: int = 60) -> int:
    """Get current request count within time window."""
    key = f"{client_ip}:{endpoint}"
    now = datetime.utcnow()
    cutoff = now - timedelta(seconds=window)
    
    return len([
        ts for ts in request_history[key]
        if ts > cutoff
    ])
```

---

## 6. Middleware Components

### 6.1 Rate Limiting Middleware

**File**: [backend/app/middleware/rate_limiter.py](backend/app/middleware/rate_limiter.py)

```python
from starlette.middleware.base import BaseHTTPMiddleware
from datetime import datetime, timedelta

class RateLimitingMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, limits: dict = None):
        """
        limits: {
            "/auth/login": (10, 60),
            "/auth/register": (3, 60),
        }
        """
        super().__init__(app)
        self.limits = limits or {}
        self.request_counts = {}  # {ip:path: [timestamps]}
    
    async def dispatch(self, request, call_next):
        client_ip = request.client.host if request.client else "unknown"
        path = request.url.path
        key = f"{client_ip}:{path}"
        
        # Check rate limit for this endpoint
        if path in self.limits:
            limit, window = self.limits[path]
            now = datetime.utcnow()
            
            # Clean old timestamps
            if key in self.request_counts:
                cutoff = now - timedelta(seconds=window)
                self.request_counts[key] = [
                    ts for ts in self.request_counts[key]
                    if ts > cutoff
                ]
            else:
                self.request_counts[key] = []
            
            # Check limit
            if len(self.request_counts[key]) >= limit:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded"}
                )
            
            # Record request
            self.request_counts[key].append(now)
        
        response = await call_next(request)
        return response
```

### 6.2 Security Headers Middleware

**File**: [backend/app/middleware/security.py](backend/app/middleware/security.py)

```python
from starlette.middleware.base import BaseHTTPMiddleware

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all responses."""
    
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        
        # Prevent MIME sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"
        
        # Enable XSS protection
        response.headers["X-XSS-Protection"] = "1; mode=block"
        
        # Prevent clickjacking
        response.headers["X-Frame-Options"] = "DENY"
        
        # Content Security Policy
        response.headers["Content-Security-Policy"] = "default-src 'self'"
        
        # Referrer policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        return response
```

---

## 7. Docker & Deployment

### 7.1 docker-compose Configuration

**File**: [docker-compose.yml](docker-compose.yml)

```yaml
version: '3.8'

services:
  backend:
    image: securenote-backend
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - DATABASE_URL=sqlite:///./database/securenote.db
      - JWT_SECRET_KEY=${JWT_SECRET_KEY}
      - SMTP_EMAIL=${SMTP_EMAIL}
      - SMTP_PASSWORD=${SMTP_PASSWORD}
    volumes:
      - ./backend/database:/app/database
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 40s

  frontend:
    image: securenote-frontend
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    depends_on:
      backend:
        condition: service_healthy
    environment:
      - VITE_API_URL=http://localhost:8000
    volumes:
      - ./frontend:/app
      - /app/node_modules

networks:
  default:
    name: securenote-network
```

### 7.2 Backend Dockerfile

**File**: [backend/Dockerfile](backend/Dockerfile)

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY . .

# Create database directory
RUN mkdir -p /app/database

# Run FastAPI server
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## 8. Utility Functions

### 8.1 Helper Utilities

**File**: [backend/app/utils/helpers.py](backend/app/utils/helpers.py)

```python
"""Helper functions for common operations."""

from app.security.auth_utils import get_user_from_token
from fastapi import HTTPException, status

def extract_user_id_from_request(authorization_header: str) -> int:
    """Extract user ID from JWT in Authorization header."""
    if not authorization_header or not authorization_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization"
        )
    
    token = authorization_header.split(" ")[1]
    user_info = get_user_from_token(token)
    
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )
    
    return user_info[0]

def safe_json_loads(json_str: str, default: dict = None) -> dict:
    """Safely parse JSON with default fallback."""
    import json
    try:
        return json.loads(json_str)
    except:
        return default or {}
```

---

## 9. File Tree

```
backend/
├── app/
│   ├── api/
│   │   ├── auth.py                    # Auth endpoints
│   │   ├── notes.py                   # Notes endpoints
│   │   ├── security.py                # Security analysis endpoints
│   │   ├── websocket.py               # WebSocket alerts
│   │   ├── ws.py                      # Alt WebSocket implementation
│   │   └── demo.py                    # Test data endpoints
│   ├── middleware/
│   │   ├── rate_limiter.py           # Rate limiting middleware
│   │   ├── security.py                # Security headers middleware
│   │   └── __init__.py
│   ├── services/
│   │   ├── anomaly.py                 # Anomaly detection rules
│   │   ├── decision.py                # Threat response decisions
│   │   ├── fallback_handlers.py       # Graceful error handling
│   │   ├── feature_extractor.py      # ML feature prep
│   │   ├── model.py                   # ML model (if used)
│   │   ├── mfa.py                     # MFA services
│   │   ├── crypto.py                  # Encryption services
│   │   └── __init__.py
│   ├── utils/
│   │   ├── rate_limiter.py            # Rate limiter utility
│   │   ├── email_utils.py             # Email sending (Gmail SMTP)
│   │   ├── helpers.py                 # Miscellaneous helpers
│   │   └── __init__.py
│   ├── models/
│   │   ├── user.py                    # User schemas
│   │   ├── note.py                    # Note schemas
│   │   └── __init__.py
│   ├── security/
│   │   ├── auth_utils.py              # bcrypt, JWT, token extraction
│   │   ├── encryption.py              # AES-256-GCM for logs
│   │   ├── jwt_middleware.py          # JWT decorator
│   │   ├── mfa.py                     # TOTP code generation
│   │   └── __init__.py
│   ├── main.py                        # FastAPI app initialization
│   └── __init__.py
├── database/
│   ├── db.py                          # Database schema & CRUD
│   └── securenote.db                  # SQLite database (runtime)
├── Dockerfile
├── requirements.txt
└── .env (local only)
```

---

## 10. Startup Sequence

```
docker compose up -d --build

1. Build images (backend Dockerfile, frontend Dockerfile.dev)
2. Start backend container
   - Run startup event → init_db()
   - Create tables if not exist
   - Start FastAPI server on :8000
   - Wait for healthcheck to pass (3 retries)
3. Start frontend container (depends_on backend healthy)
   - Install npm dependencies
   - Start Vite dev server on :3000
   - Connect to backend API
4. System ready
```

---

## Summary

| Component | Purpose | Type |
|-----------|---------|------|
| **FastAPI App** | Core server framework | Async request handling |
| **CORS Middleware** | Allow frontend communication | Security |
| **Rate Limiting** | Prevent brute-force attacks | Security |
| **Security Headers** | Add HTTP security headers | Security |
| **Email Service** | Send alerts & recovery codes | Notification |
| **WebSocket** | Real-time security alerts | Real-time alerts |
| **Anomaly Detection** | Rule-based threat analysis | AI/ML |
| **Decision Engine** | Determine security response | Logic |
| **Fallback Handlers** | Graceful error recovery | Reliability |
| **Health Check** | Docker container monitoring | Infrastructure |

---

**Complete Backend Architecture**:
- **Part 1** (Auth & Security): PBKDF2 keys, JWT, MFA, password hashing
- **Part 2** (Data Management): SQLite schema, encrypted notes, CRUD operations
- **Part 3** (Infrastructure): FastAPI, email, WebSocket, anomaly detection, rate limiting
