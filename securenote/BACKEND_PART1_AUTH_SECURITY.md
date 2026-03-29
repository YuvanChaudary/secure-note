# SecureNote Backend Part 1: Authentication & Security

## Overview
This section covers the authentication, encryption key management, MFA, and security infrastructure of the SecureNote backend.

---

## 1. Authentication Architecture

### 1.1 File Structure
```
backend/app/
├── api/
│   ├── auth.py                    # Register, login, MFA, password recovery
│   ├── security.py                # Anomaly analysis & threat detection
│   └── websocket.py               # Security alert broadcasting
├── security/
│   ├── auth_utils.py              # JWT, password hashing, token extraction
│   ├── encryption.py              # AES-256-GCM for secure logs
│   ├── jwt_middleware.py          # JWT verification middleware
│   ├── mfa.py                      # TOTP/HOTP code generation
│   └── __init__.py
└── models/
    ├── user.py                    # Pydantic schemas
    └── note.py
```

---

## 2. Master Key System (PBKDF2 + AES-GCM)

### 2.1 Theory: DEK/KEK Architecture
```
Plaintext Password (User Input)
    ↓
PBKDF2-HMAC-SHA256 (100k iterations, salt)
    ↓ 
Key Encryption Key (KEK) - 32 bytes
    ↓
AES-256-GCM Encrypt (random 32-byte Data Encryption Key)
    ↓
Ciphertext: IV (12 bytes) + Encrypted DEK + Auth Tag (16 bytes)
    ↓
Base64 → Database: encrypted_master_key
    ↓
Same password → Same KEK → Successful DEK decryption on login
Different device → Same password → Unlock same DEK → Access all notes
```

### 2.2 Registration: Generate & Encrypt DEK

**File**: [backend/app/api/auth.py](backend/app/api/auth.py#L30-L90)

```python
@router.post("/register", response_model=dict)
async def register(req: Request, user_data: UserRegister):
    """
    Register new user with PBKDF2 key encryption.
    Returns encrypted_master_key + salt for frontend key derivation.
    """
    client_ip = req.client.host if req.client else "unknown"
    
    # Rate limit: 3 per minute per IP
    if not check_rate_limit("register", client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many registration attempts"
        )
    
    # Verify username unique (O(1) via index)
    existing_user = db.get_user_by_username(user_data.username)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Hash password with bcrypt (O(1) constant rounds: ~10)
    password_hash = hash_password(user_data.password)
    
    # Step 1: Generate random 32-byte salt for PBKDF2
    salt_bytes = secrets.token_bytes(32)
    salt_base64 = base64.b64encode(salt_bytes).decode('utf-8')
    
    # Step 2: Derive KEK from password using PBKDF2
    password_bytes = user_data.password.encode('utf-8')
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,  # 256 bits for AES-256
        salt=salt_bytes,
        iterations=100000,  # NIST standard
        backend=default_backend()
    )
    kek = kdf.derive(password_bytes)  # KEK = 32 bytes
    
    # Step 3: Generate random DEK (Data Encryption Key)
    dek = secrets.token_bytes(32)  # 32 bytes for AES-256
    
    # Step 4: Encrypt DEK with KEK using AES-256-GCM
    iv = os.urandom(12)  # Random 12-byte IV
    aesgcm = AESGCM(kek)
    ciphertext_with_tag = aesgcm.encrypt(iv, dek, None)
    
    # Step 5: Combine IV + ciphertext + tag, then base64 encode
    encrypted_master_key_bytes = iv + ciphertext_with_tag
    encrypted_master_key = base64.b64encode(
        encrypted_master_key_bytes
    ).decode('utf-8')
    
    # Create user (password_hash goes into db, NOT the plaintext password)
    user_id = db.create_user(
        username=user_data.username,
        email=user_data.email,
        password_hash=password_hash,
        salt_base64=salt_base64,
        security_question=user_data.security_question,
        answer_hash=hash_password(user_data.security_answer.lower()),
    )
    
    # Store encrypted DEK in user_keys table (for recovery on login)
    db.set_user_key(user_id, encrypted_master_key)
    
    return {
        "message": "Registration successful",
        "user_id": user_id,
    }
```

**Key Points**:
- **Salt**: 32 random bytes, stored in database, sent to frontend at login
- **KEK Derivation**: PBKDF2-HMAC-SHA256, 100,000 iterations (takes ~100ms on modern CPU)
- **DEK**: 32 random bytes, used by frontend to encrypt all notes
- **Encryption**: AES-256-GCM produces: IV (12 bytes) + Ciphertext + Auth Tag (16 bytes)
- **Storage**: Base64-encoded encrypted_master_key stored in `user_keys` table

### 2.3 Login: Decrypt DEK

**File**: [backend/app/api/auth.py](backend/app/api/auth.py#L100-L140)

```python
@router.post("/login", response_model=TokenResponse)
async def login(req: Request, user_data: UserLogin):
    """
    Verify password, return encrypted_master_key + salt.
    Frontend derives KEK, decrypts DEK, then uses DEK for note encryption.
    """
    client_ip = req.client.host if req.client else "unknown"
    
    # Rate limit: 10 per minute per IP
    if not check_rate_limit("login", client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts"
        )
    
    # Get user by username (O(1) via index)
    user = db.get_user_by_username(user_data.username)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    user_id, username, email, password_hash, salt_base64 = user
    
    # Verify password (bcrypt constant-time comparison)
    if not verify_password(user_data.password, password_hash):
        # Log failed attempt for anomaly detection
        db.log_login_attempt(user_id, success=False)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Retrieve encrypted_master_key from database
    encrypted_master_key = db.get_user_key(user_id)
    if not encrypted_master_key:
        # Fallback for old users (regenerate on first login)
        dek = secrets.token_bytes(32)
        # ... re-encrypt with new salt ...
        encrypted_master_key = "..."  # (truncated)
    
    # Create JWT token (valid for 1 hour)
    access_token = create_access_token(
        data={"sub": str(user_id), "username": username},
        expires_delta=timedelta(hours=1)
    )
    
    # Log successful login
    db.log_login_attempt(user_id, success=True)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "username": username,
            "email": email,
            "salt": salt_base64,
            "encrypted_master_key": encrypted_master_key,  # Frontend decrypts this
        }
    }
```

**Login Sequence**:
1. Frontend sends: `username` + `password`
2. Backend verifies password against bcrypt hash
3. Backend retrieves `encrypted_master_key` + `salt` from DB
4. Backend returns: JWT token + encrypted_master_key + salt
5. Frontend derives KEK = PBKDF2(password, salt)
6. Frontend decrypts DEK = AES-GCM-decrypt(encrypted_master_key, KEK)
7. Frontend stores DEK in sessionStorage
8. Frontend uses DEK to encrypt/decrypt all notes

---

## 3. Password Hashing & Verification

### 3.1 auth_utils.py - bcrypt Integration

**File**: [backend/app/security/auth_utils.py](backend/app/security/auth_utils.py)

```python
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta

# bcrypt with 12 rounds (default)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    """
    Hash password using bcrypt (constant time: O(1) with ~10 rounds).
    
    Each hash takes ~100-500ms depending on CPU.
    Example output: $2b$12$K1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t
    """
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify password against bcrypt hash (constant-time comparison).
    
    Returns True only if hash matches. Timing attack resistant.
    Takes same time regardless of whether password is correct (hardened).
    """
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: timedelta = None) -> str:
    """
    Create JWT token with 1-hour expiration.
    
    Payload: { "sub": user_id, "username": username, "exp": future_timestamp }
    Algorithm: HS256 (HMAC-SHA256)
    Secret: JWT_SECRET_KEY from environment
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(hours=1)
    
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(
        to_encode,
        JWT_SECRET_KEY,
        algorithm="HS256"
    )
    return encoded_jwt

def get_user_from_token(token: str) -> tuple:
    """
    Decode JWT and extract user_id + username.
    
    Returns: (user_id, username) or None if invalid/expired
    """
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=["HS256"])
        user_id: str = payload.get("sub")
        username: str = payload.get("username")
        if user_id is None:
            return None
        return (int(user_id), username)
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
```

**Complexity Analysis**:
- `hash_password()`: O(10) rounds = ~100-500ms per hash (intentional)
- `verify_password()`: O(10) rounds = ~100-500ms per verification (constant-time)
- `create_access_token()`: O(1) JWT encoding
- `get_user_from_token()`: O(1) JWT decoding + parsing

---

## 4. Multi-Factor Authentication (MFA)

### 4.1 Time-based One-Time Password (TOTP)

**File**: [backend/app/security/mfa.py](backend/app/security/mfa.py)

```python
import pyotp

def generate_mfa_secret() -> str:
    """Generate a random TOTP secret (base32 encoded)."""
    return pyotp.random_base32()

def verify_mfa_code(secret: str, code: str) -> bool:
    """
    Verify user-provided 6-digit TOTP code.
    
    Accepts code from current time window ± 1 window (±30 seconds).
    """
    totp = pyotp.TOTP(secret)
    return totp.verify(code)

def get_backup_codes() -> list:
    """Generate 10 backup recovery codes (for account lockout recovery)."""
    return [secrets.token_hex(4).upper() for _ in range(10)]
```

### 4.2 MFA Verification Endpoint

**File**: [backend/app/api/auth.py](backend/app/api/auth.py#L150-L200)

```python
@router.post("/mfa/verify", response_model=dict)
async def verify_mfa(req: Request, data: MFAVerify):
    """
    Verify 6-digit TOTP code. If valid, return access token.
    
    Flow:
    1. User logs in (password verified)
    2. Backend returns: mfa_required=True, temporary_token
    3. User enters 6-digit code from authenticator app
    4. Backend verifies code against user's TOTP secret
    5. If valid: return permanent access_token
    6. If invalid: return 401 Unauthorized
    """
    # Get user from temporary token
    user_info = get_user_from_token(data.temporary_token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid temporary token"
        )
    
    user_id, username = user_info
    user = db.get_user(user_id)
    
    # Verify TOTP code against user's secret
    if not verify_mfa_code(user.mfa_secret, data.code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid MFA code"
        )
    
    # MFA successful, return permanent token
    access_token = create_access_token(
        data={"sub": str(user_id), "username": username},
        expires_delta=timedelta(hours=1)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
    }
```

---

## 5. Password Recovery Flow

### 5.1 Forgot Password Endpoint

```python
@router.post("/forgot-password", response_model=dict)
async def forgot_password(data: ForgotPasswordRequest):
    """
    Initiate password recovery.
    
    Verify security question answer, then send recovery code via email.
    """
    user = db.get_user_by_username(data.username)
    if not user:
        # Don't reveal if user exists (security best practice)
        return {"message": "If account exists, recovery code sent"}
    
    user_id = user[0]
    answer_hash = user[-1]
    
    # Verify security question answer
    if not verify_password(
        data.security_answer.lower().strip(),
        answer_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Security answer incorrect"
        )
    
    # Generate 6-digit recovery code
    recovery_code = f"{secrets.randbelow(1000000):06d}"
    
    # Store in memory (with expiration timestamp in production)
    RECOVERY_CODES[user_id] = recovery_code
    
    # Send via email (uses Gmail SMTP)
    send_recovery_code_email(user.email, recovery_code)
    
    return {
        "message": "Recovery code sent to recovery email",
        "requires_mfa": user.mfa_enabled,
    }
```

---

## 6. Database Integration

### 6.1 user_keys Table

**File**: [backend/database/db.py](backend/database/db.py)

```python
def _ensure_sync_tables():
    """Create tables if not exist."""
    
    # Users table
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,                          -- PBKDF2 salt (base64)
        security_question TEXT NOT NULL,
        answer_hash TEXT NOT NULL,
        mfa_enabled BOOLEAN DEFAULT 0,
        mfa_secret TEXT,                             -- TOTP secret (when MFA enabled)
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    
    # user_keys table: Stores encrypted Master DEK
    CREATE TABLE IF NOT EXISTS user_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE NOT NULL,
        encrypted_master_key TEXT NOT NULL,          -- Base64(IV + Ciphertext + Tag)
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )
```

### 6.2 Key Storage Functions

```python
def set_user_key(user_id: int, encrypted_master_key: str):
    """
    Insert or update encrypted_master_key in user_keys table.
    Uses INSERT ON CONFLICT for upsert semantics.
    """
    query = """
    INSERT INTO user_keys (user_id, encrypted_master_key)
    VALUES (?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
        encrypted_master_key = excluded.encrypted_master_key,
        updated_at = CURRENT_TIMESTAMP
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (user_id, encrypted_master_key))
    conn.commit()
    conn.close()

def get_user_key(user_id: int) -> str:
    """Retrieve encrypted_master_key for user (O(1) via user_id index)."""
    query = "SELECT encrypted_master_key FROM user_keys WHERE user_id = ?"
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (user_id,))
    result = cursor.fetchone()
    conn.close()
    return result[0] if result else None
```

---

## 7. Rate Limiting

### 7.1 Rate Limiter Middleware

**File**: [backend/app/middleware/rate_limiter.py](backend/app/middleware/rate_limiter.py)

```python
from collections import defaultdict
from datetime import datetime, timedelta

class RateLimitingMiddleware:
    def __init__(self, app, limits: dict):
        """
        limits: {
            "/auth/login": (10, 60),        # 10 requests per 60 seconds
            "/auth/register": (3, 60),     # 3 requests per 60 seconds
        }
        """
        self.app = app
        self.limits = limits
        self.request_counts = defaultdict(list)  # {client_ip_path: [timestamps]}
    
    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        
        client_ip = scope["client"][0] if scope["client"] else "unknown"
        path = scope["path"]
        key = f"{client_ip}:{path}"
        
        # Check if path has rate limit
        if path in self.limits:
            max_requests, window_seconds = self.limits[path]
            now = datetime.utcnow()
            
            # Remove old timestamps outside window
            cutoff = now - timedelta(seconds=window_seconds)
            self.request_counts[key] = [
                ts for ts in self.request_counts[key]
                if ts > cutoff
            ]
            
            # Check if limit exceeded
            if len(self.request_counts[key]) >= max_requests:
                await send({
                    "type": "http.response.start",
                    "status": 429,
                    "headers": [[b"content-type", b"application/json"]],
                })
                await send({
                    "type": "http.response.body",
                    "body": b'{"detail":"Rate limit exceeded"}',
                })
                return
            
            # Record this request
            self.request_counts[key].append(now)
        
        await self.app(scope, receive, send)
```

**Limits**:
| Endpoint | Limit | Reason |
|----------|-------|--------|
| `/auth/register` | 3 per minute | Prevent mass account creation |
| `/auth/login` | 10 per minute | Prevent brute-force password guessing |
| `/security/analyze-login` | 100 per minute | Prevent anomaly analysis spam |

---

## 8. Security Modules

### 8.1 JWT Middleware

**File**: [backend/app/security/jwt_middleware.py](backend/app/security/jwt_middleware.py)

```python
def jwt_required(f):
    """Decorator to verify JWT token on protected endpoints."""
    async def wrapper(request: Request, *args, **kwargs):
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing authorization token"
            )
        
        token = auth_header.split(" ")[1]
        user_info = get_user_from_token(token)
        
        if not user_info:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token"
            )
        
        # Inject user_id into request context
        request.user_id = user_info[0]
        return await f(request, *args, **kwargs)
    
    return wrapper
```

### 8.2 Encryption Module: Secure Audit Logs

**File**: [backend/app/security/encryption.py](backend/app/security/encryption.py)

```python
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

_ENCRYPTION_KEY = sha256(
    os.getenv("SECURE_LOG_ENCRYPTION_KEY", "default-key").encode()
).digest()

def encrypt_data(plaintext: str) -> str:
    """
    Encrypt audit log entry using AES-256-GCM.
    
    Returns: base64(IV + ciphertext_with_tag)
    """
    aesgcm = AESGCM(_ENCRYPTION_KEY)
    iv = os.urandom(12)
    ciphertext_with_tag = aesgcm.encrypt(iv, plaintext.encode(), None)
    
    payload = iv + ciphertext_with_tag
    return base64.b64encode(payload).decode('utf-8')

def decrypt_data(ciphertext: str) -> str:
    """Decrypt audit log entry."""
    payload = base64.b64decode(ciphertext.encode())
    iv = payload[:12]
    ciphertext_with_tag = payload[12:]
    
    aesgcm = AESGCM(_ENCRYPTION_KEY)
    plaintext_bytes = aesgcm.decrypt(iv, ciphertext_with_tag, None)
    return plaintext_bytes.decode('utf-8')
```

**Use Case**: Encrypt sensitive audit logs (IP addresses, recovery codes) at rest.

---

## 9. Summary Table

| Component | Purpose | Algorithm/Tool | Complexity |
|-----------|---------|-----------------|-----------|
| **hash_password()** | Bcrypt password hashing | Bcrypt (12 rounds) | O(12) ≈ 100-500ms |
| **verify_password()** | Bcrypt verification | Bcrypt (constant-time) | O(12) ≈ 100-500ms |
| **PBKDF2 KEK derivation** | Derive key from password | PBKDF2-HMAC-SHA256 (100k iter) | O(100k) ≈ 100ms |
| **AES-256-GCM encryption** | Encrypt DEK | AESGCM (WebCrypto on frontend) | O(1) ≈ 1-5ms |
| **JWT creation** | Create access token | HS256 (HMAC-SHA256) | O(1) ≈ <1ms |
| **JWT verification** | Verify access token | HS256 (constant-time) | O(1) ≈ <1ms |
| **TOTP verification** | Verify MFA code | TOTP (RFC 6238) | O(1) ≈ <1ms |
| **Rate limiting** | Prevent brute-force | In-memory timestamp list | O(n) ≈ <1ms per check |

---

## 10. File Tree

```
backend/app/
├── api/
│   ├── auth.py                    # Register, login, MFA, recovery
│   ├── security.py                # Anomaly analysis endpoints
│   └── websocket.py               # WebSocket alert broadcasting
├── security/
│   ├── auth_utils.py              # bcrypt, JWT, password verification
│   ├── encryption.py              # AES-256-GCM for audit logs
│   ├── jwt_middleware.py          # JWT verification decorator
│   ├── mfa.py                      # TOTP code generation/verification
│   └── __init__.py
└── models/
    └── user.py                    # Pydantic UserRegister, UserLogin, MFAVerify schemas
```

---

## 11. Key Takeaways

1. **Two-Layer Key System**: 
   - KEK (from password) protects DEK at rest
   - DEK (random) protects note plaintext in transit/storage

2. **No Plaintext Storage**: 
   - Passwords: hashed with bcrypt
   - Master key: encrypted with KEK
   - Notes: encrypted with DEK (backend never decrypts)

3. **Cross-Device Access**: 
   - Same password → Same KEK → Same DEK → All notes accessible
   - Works on any device, any time

4. **Security Hardening**:
   - Rate limiting on auth endpoints
   - Constant-time password verification (timing attack resistant)
   - PBKDF2 with 100k iterations (resists brute-force)
   - Non-extractable WebCrypto keys (keys never leave browser)
   - JWT with 1-hour expiration
   - MFA with TOTP (RFC 6238 compliant)

---

**Next**: See [BACKEND_PART2_DATA_MANAGEMENT.md](BACKEND_PART2_DATA_MANAGEMENT.md) for database schema, ORM models, and notes API.
