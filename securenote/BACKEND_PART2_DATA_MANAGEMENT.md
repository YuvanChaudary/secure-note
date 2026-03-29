# SecureNote Backend Part 2: Data Management & Notes API

## Overview
This section covers database schema, SQLAlchemy ORM models, and encrypted notes persistence.

---

## 1. Database Architecture

### 1.1 SQLite Schema Overview

**File**: [backend/database/db.py](backend/database/db.py)

```sql
-- Table 1: Users
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,                      -- Base64 PBKDF2 salt
    security_question TEXT NOT NULL,
    answer_hash TEXT NOT NULL,               -- Hashed security answer
    mfa_enabled BOOLEAN DEFAULT 0,
    mfa_secret TEXT,                         -- TOTP secret (if MFA enabled)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table 2: user_keys (Encrypted Master DEK)
CREATE TABLE user_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE NOT NULL,
    encrypted_master_key TEXT NOT NULL,      -- Base64(IV + Ciphertext + Tag)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Table 3: Notes (Encrypted)
CREATE TABLE notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title_cipher TEXT NOT NULL,              -- Encrypted note title
    body_cipher TEXT NOT NULL,               -- Encrypted note body
    salt TEXT NOT NULL,                      -- Note-specific salt
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Table 4: Login Attempts (Audit Trail)
CREATE TABLE login_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    success BOOLEAN NOT NULL,
    ip_address TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Table 5: Security Alerts
CREATE TABLE security_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    alert_type TEXT,                         -- "failed_login", "anomaly", "mfa_bypass"
    details TEXT,                            -- JSON details
    severity TEXT DEFAULT 'low',             -- "low", "medium", "high", "critical"
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
```

### 1.2 Database Initialization Function

```python
async def init_db():
    """
    Initialize database tables on backend startup.
    Creates all tables if they don't exist.
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Create all tables
    cursor.execute("CREATE TABLE IF NOT EXISTS users (...)")
    cursor.execute("CREATE TABLE IF NOT EXISTS user_keys (...)")
    cursor.execute("CREATE TABLE IF NOT EXISTS notes (...)")
    cursor.execute("CREATE TABLE IF NOT EXISTS login_attempts (...)")
    cursor.execute("CREATE TABLE IF NOT EXISTS security_alerts (...)")
    
    # Create indices for performance
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_id ON notes(user_id)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_username ON users(username)")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_user_keys ON user_keys(user_id)")
    
    conn.commit()
    conn.close()
    logger.info("Database initialized successfully")
```

---

## 2. SQLAlchemy ORM Models

### 2.1 User Model

**File**: [backend/app/models/user.py](backend/app/models/user.py)

```python
from pydantic import BaseModel, EmailStr, validator
from typing import Optional

# Pydantic Schema for Request Validation
class UserRegister(BaseModel):
    username: str
    email: EmailStr                             # Must be valid email
    password: str
    security_question: str
    security_answer: str
    
    @validator('username')
    def username_alphanumeric(cls, v):
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError("Username must be alphanumeric")
        if len(v) < 3:
            raise ValueError("Username must be at least 3 chars")
        return v
    
    @validator('password')
    def password_strength(cls, v):
        """
        Enforce password complexity:
        - At least 8 characters
        - At least 1 uppercase letter
        - At least 1 lowercase letter
        - At least 1 digit
        - At least 1 special character
        """
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain digit")
        if not re.search(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>?]", v):
            raise ValueError("Password must contain special character")
        return v

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    salt: str
    encrypted_master_key: str                  # Returned to frontend for key derivation
    created_at: str
    
    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse
```

### 2.2 Note Model

**File**: [backend/app/models/note.py](backend/app/models/note.py)

```python
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class NoteSave(BaseModel):
    """Request schema for saving encrypted note."""
    title_cipher: str                          # Base64(IV + Ciphertext + Tag)
    body_cipher: str                           # Base64(IV + Ciphertext + Tag)
    salt: Optional[str] = None                 # Note-specific salt (optional)

class NoteResponse(BaseModel):
    """Response schema for retrieving encrypted note."""
    id: int
    user_id: int
    title_cipher: str
    body_cipher: str
    salt: Optional[str]
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class NoteUpdate(BaseModel):
    """Request schema for updating encrypted note."""
    id: int
    title_cipher: str
    body_cipher: str
    salt: Optional[str] = None

# SQLAlchemy ORM Model
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime as dt

class Note(Base):
    """SQLAlchemy ORM model for notes table."""
    __tablename__ = "notes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title_cipher = Column(String, nullable=False)                  # Encrypted
    body_cipher = Column(String, nullable=False)                   # Encrypted
    salt = Column(String, nullable=True)
    created_at = Column(DateTime, default=dt.utcnow)
    updated_at = Column(DateTime, default=dt.utcnow, onupdate=dt.utcnow)
    
    # Relationship
    user = relationship("User", back_populates="notes")
```

---

## 3. Notes API Endpoints

### 3.1 File Structure

**File**: [backend/app/api/notes.py](backend/app/api/notes.py)

```python
from fastapi import APIRouter, Depends, HTTPException, Request, status
from app.security.auth_utils import extract_token_from_header, get_user_from_token
from app.utils.rate_limiter import check_rate_limit
from database.db import get_session

router = APIRouter(prefix="/notes", tags=["notes"])

def get_current_user_from_request(req: Request) -> int:
    """
    Extract authenticated user ID from JWT token in Authorization header.
    
    Header format: "Authorization: Bearer <JWT_TOKEN>"
    """
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token",
        )

    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )

    return user_info[0]  # Return user_id
```

### 3.2 Save Note Endpoint (POST /notes/save)

**Purpose**: Persist encrypted note only (no decryption on backend)

```python
@router.post("/save", response_model=dict)
async def save_note(
    req: Request,
    note_data: NoteSave,
    session: AsyncSession = Depends(get_session),
):
    """
    Save encrypted note payload exactly as received.
    
    Frontend workflow:
    1. Get passwordKey from sessionStorage
    2. Derive AES key: key = PBKDF2(passwordKey, salt)
    3. Encrypt: title_cipher = AES-encrypt(title, key)
    4. Encrypt: body_cipher = AES-encrypt(body, key)
    5. Send POST /notes/save with ciphertexts
    6. Backend stores ciphertexts directly (no transformation)
    
    Request:
    {
        "title_cipher": "base64(IV + Ciphertext + Tag)",
        "body_cipher": "base64(IV + Ciphertext + Tag)",
        "salt": "base64(32-byte salt)"
    }
    
    Response:
    {
        "id": 123,
        "message": "Note saved"
    }
    """
    user_id = get_current_user_from_request(req)
    
    # Rate limit: 100 saves per minute per user
    if not check_rate_limit("note_save", str(user_id)):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many note saves. Try again later."
        )
    
    # Database operation: insert or update
    note = Note(
        user_id=user_id,
        title_cipher=note_data.title_cipher,
        body_cipher=note_data.body_cipher,
        salt=note_data.salt,
    )
    session.add(note)
    await session.commit()
    await session.refresh(note)
    
    return {
        "id": note.id,
        "message": "Note saved successfully",
        "created_at": note.created_at,
    }
```

### 3.3 Get Note Endpoint (GET /notes/{note_id})

**Purpose**: Retrieve encrypted note (frontend decrypts locally)

```python
@router.get("/{note_id}", response_model=NoteResponse)
async def get_note(
    req: Request,
    note_id: int,
    session: AsyncSession = Depends(get_session),
):
    """
    Retrieve encrypted note by ID.
    
    Frontend receives: title_cipher, body_cipher, salt
    Frontend decrypts: 
    1. key = PBKDF2(passwordKey, salt)
    2. title = AES-decrypt(title_cipher, key)
    3. body = AES-decrypt(body_cipher, key)
    
    Response:
    {
        "id": 123,
        "user_id": 1,
        "title_cipher": "base64(...)",
        "body_cipher": "base64(...)",
        "salt": "base64(...)",
        "created_at": "2024-01-15T10:30:00",
        "updated_at": "2024-01-15T10:30:00"
    }
    """
    user_id = get_current_user_from_request(req)
    
    # Fetch note (O(1) via primary key index)
    query = select(Note).filter(
        Note.id == note_id,
        Note.user_id == user_id  # Ensure user owns note
    )
    result = await session.execute(query)
    note = result.scalar_one_or_none()
    
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found or access denied"
        )
    
    return NoteResponse.from_orm(note)
```

### 3.4 List Notes Endpoint (GET /notes/list)

**Purpose**: Get list of user's encrypted notes (metadata only)

```python
@router.get("/list", response_model=list[NoteResponse])
async def list_notes(
    req: Request,
    session: AsyncSession = Depends(get_session),
):
    """
    Retrieve all notes owned by authenticated user.
    
    Returns list of NoteResponse objects (title/body still encrypted).
    Frontend can display them without decryption (encrypted titles shown as blobs).
    
    Complexity: O(n) where n = user's note count
    */
    user_id = get_current_user_from_request(req)
    
    # Fetch all notes for user (O(n) scan on user_id index)
    query = (
        select(Note)
        .filter(Note.user_id == user_id)
        .order_by(Note.created_at.desc())
    )
    result = await session.execute(query)
    notes = result.scalars().all()
    
    return [NoteResponse.from_orm(note) for note in notes]
```

### 3.5 Update Note Endpoint (PUT /notes/{note_id})

**Purpose**: Update encrypted note content

```python
@router.put("/{note_id}", response_model=NoteResponse)
async def update_note(
    req: Request,
    note_id: int,
    note_data: NoteSave,
    session: AsyncSession = Depends(get_session),
):
    """
    Update existing note's encrypted content.
    
    Frontend workflow:
    1. Load existing note via GET /notes/{note_id}
    2. Decrypt: title = AES-decrypt(title_cipher, key)
    3. Decrypt: body = AES-decrypt(body_cipher, key)
    4. Modify plaintext (title, body)
    5. Re-encrypt: new_title_cipher = AES-encrypt(title, key)
    6. Re-encrypt: new_body_cipher = AES-encrypt(body, key)
    7. Send PUT /notes/{note_id} with new ciphertexts
    8. Backend updates ciphertexts only
    
    Request:
    {
        "title_cipher": "base64(IV + new_ciphertext + tag)",
        "body_cipher": "base64(IV + new_ciphertext + tag)",
        "salt": "base64(salt)"
    }
    """
    user_id = get_current_user_from_request(req)
    
    # Fetch note
    query = select(Note).filter(
        Note.id == note_id,
        Note.user_id == user_id
    )
    result = await session.execute(query)
    note = result.scalar_one_or_none()
    
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    # Update encrypted fields only
    note.title_cipher = note_data.title_cipher
    note.body_cipher = note_data.body_cipher
    note.salt = note_data.salt
    note.updated_at = datetime.utcnow()
    
    await session.commit()
    await session.refresh(note)
    
    return NoteResponse.from_orm(note)
```

### 3.6 Delete Note Endpoint (DELETE /notes/{note_id})

**Purpose**: Soft or hard delete note

```python
@router.delete("/{note_id}", response_model=dict)
async def delete_note(
    req: Request,
    note_id: int,
    session: AsyncSession = Depends(get_session),
):
    """
    Delete note by ID.
    
    Only note owner can delete.
    """
    user_id = get_current_user_from_request(req)
    
    query = select(Note).filter(
        Note.id == note_id,
        Note.user_id == user_id
    )
    result = await session.execute(query)
    note = result.scalar_one_or_none()
    
    if not note:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found"
        )
    
    # Hard delete (in production, use soft delete with deleted_at timestamp)
    await session.delete(note)
    await session.commit()
    
    return {"message": "Note deleted"}
```

---

## 4. Database Access Layer

### 4.1 SQLAlchemy Session Management

**File**: [backend/database/db.py](backend/database/db.py)

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base

# Async SQLite engine
DATABASE_URL = "sqlite+aiosqlite:///./database/securenote.db"

engine = create_async_engine(
    DATABASE_URL,
    echo=False,  # Set to True for SQL query logging
    future=True
)

AsyncSessionLocal = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    future=True
)

Base = declarative_base()

async def get_session() -> AsyncSession:
    """
    FastAPI dependency for database session.
    
    Usage:
    @router.get("/endpoint")
    async def my_endpoint(session: AsyncSession = Depends(get_session)):
        # Use session for queries
        pass
    
    Automatically closed after request.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
```

### 4.2 Synchronous Database Functions (for init)

```python
import sqlite3

def create_user(
    username: str,
    email: str,
    password_hash: str,
    salt_base64: str,
    security_question: str,
    answer_hash: str,
) -> int:
    """
    Create new user in synchronous mode (for initialization).
    
    Returns: user_id (auto-incremented)
    """
    query = """
    INSERT INTO users (
        username, email, password_hash, salt,
        security_question, answer_hash
    ) VALUES (?, ?, ?, ?, ?, ?)
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (
        username, email, password_hash, salt_base64,
        security_question, answer_hash
    ))
    conn.commit()
    user_id = cursor.lastrowid
    conn.close()
    
    return user_id

def get_user_by_username(username: str) -> tuple:
    """
    Retrieve user by username (O(1) via index).
    
    Returns: (user_id, username, email, password_hash, salt)
    """
    query = """
    SELECT id, username, email, password_hash, salt
    FROM users
    WHERE username = ?
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (username,))
    result = cursor.fetchone()
    conn.close()
    
    return result

def log_login_attempt(user_id: int, success: bool, ip_address: str = None):
    """Log login success/failure for audit trail."""
    query = """
    INSERT INTO login_attempts (user_id, success, ip_address)
    VALUES (?, ?, ?)
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (user_id, success, ip_address or "unknown"))
    conn.commit()
    conn.close()

def create_security_alert(
    user_id: int,
    alert_type: str,
    details: str,
    severity: str = "medium"
):
    """Create security alert for anomalies/threats."""
    query = """
    INSERT INTO security_alerts (user_id, alert_type, details, severity)
    VALUES (?, ?, ?, ?)
    """
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(query, (user_id, alert_type, details, severity))
    conn.commit()
    conn.close()
```

---

## 5. Data Flow: Note Encryption Lifecycle

### 5.1 Complete Encryption Journey

```
Frontend (Editor.jsx):
  1. User types note title + body
  2. Get passwordKey from sessionStorage
  3. Derive key = PBKDF2(passwordKey, salt)  [PBKDF2 = 100k iterations]
  4. titleCipher = AES-encrypt(title, key)   [Base64(IV + CT + TAG)]
  5. bodyCipher = AES-encrypt(body, key)     [Base64(IV + CT + TAG)]
  6. POST /notes/save with ciphertexts
  
Network:
  - Transmit HTTPS (encrypted) or HTTP (for dev):
    { title_cipher: "...", body_cipher: "..." }
  
Backend (notes.py):
  1. Receive ciphertexts in request body
  2. Extract user_id from JWT token
  3. Create Note(user_id, title_cipher, body_cipher)
  4. Database.commit() → INSERT into notes table
  5. Return { id: 123, message: "saved" }
  
Database (SQLite):
  - Store encrypted ciphertexts unchanged
  - Never decrypt
  - Plaintexts never touch backend memory/disk

Frontend (retrieval):
  1. GET /notes/123
  2. Receive: { title_cipher, body_cipher, salt }
  3. Derive same key = PBKDF2(passwordKey, salt)
  4. title = AES-decrypt(title_cipher, key)
  5. body = AES-decrypt(body_cipher, key)
  6. Render plaintext in editor
```

### 5.2 Cross-Device Decryption

```
Device A (Office):
  1. Note saved with salt X
  2. Frontend: key = PBKDF2(masterKey, salt X)

Device B (Home) - Later:
  1. User login → receives salt X (from DB)
  2. Frontend: key = PBKDF2(masterKey, salt X)  ← SAME KEY!
  3. key unlocks same ciphertexts
  4. Note accessible
```

---

## 6. Indexing Strategy

### 6.1 Indices for Query Optimization

```sql
-- User lookups by username (login screen)
CREATE INDEX idx_users_username ON users(username);

-- Note lookups by user_id (list/search)
CREATE INDEX idx_notes_user_id ON notes(user_id);

-- Key lookups by user_id (login DEK retrieval)
CREATE INDEX idx_user_keys_user_id ON user_keys(user_id) UNIQUE;

-- Login audit trail by user_id
CREATE INDEX idx_login_attempts_user_id ON login_attempts(user_id);

-- Security alerts by user_id
CREATE INDEX idx_security_alerts_user_id ON security_alerts(user_id);
```

### 6.2 Query Complexity

| Query | Complexity | Reason |
|-------|-----------|--------|
| Get user by username | O(1) | UNIQUE index on username |
| Get note by ID | O(1) | Primary key lookup |
| List user's notes | O(n) | Index scan on user_id, n = user's note count |
| Get user's key | O(1) | UNIQUE index on user_id |
| Delete note | O(1) | Primary key lookup + delete |

---

## 7. File Tree

```
backend/
├── database/
│   ├── db.py                      # Database init, CRUD, schema
│   └── securenote.db              # SQLite database file (runtime)
├── app/
│   ├── api/
│   │   ├── notes.py               # /notes endpoints (CRUD)
│   │   ├── auth.py                # /auth endpoints
│   │   └── security.py
│   ├── models/
│   │   ├── user.py                # User schemas (Pydantic)
│   │   └── note.py                # Note schemas (Pydantic + SQLAlchemy ORM)
│   ├── security/
│   └── main.py
└── requirements.txt
```

---

## 8. Summary

| Component | Purpose | Key Feature |
|-----------|---------|-------------|
| **users table** | User accounts | Bcrypt password_hash, PBKDF2 salt, MFA settings |
| **user_keys table** | Master key storage | Encrypted DEK (Base64 + AES-GCM) |
| **notes table** | Encrypted notes | title_cipher, body_cipher (no plaintext) |
| **login_attempts table** | Audit trail | IP, success/failure, timestamp for anomaly detection |
| **security_alerts table** | Threat detection | Alert type, severity, details (JSON) |
| **NoteResponse schema** | API serialization | Serializes Note ORM to JSON |
| **NoteSave schema** | Request validation | Validates incoming ciphertexts |
| **/notes/save** | Create/update | Stores encrypted note (O(1) insert) |
| **/notes/list** | Retrieve all | Returns user's encrypted notes (O(n) lookup) |
| **/notes/{id}** | Get one | Retrieves single encrypted note (O(1)) |
| **/notes/{id}** (DELETE) | Delete | Removes note (O(1)) |

---

**Next**: See [BACKEND_PART3_INFRASTRUCTURE.md](BACKEND_PART3_INFRASTRUCTURE.md) for FastAPI app setup, email notifications, WebSocket alerts, and utility services.
