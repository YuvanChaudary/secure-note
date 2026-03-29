import jwt
import os
from datetime import datetime, timedelta
from typing import Optional

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "securenote-jwt-secret-key-2024-change-in-production")
ALGORITHM = "HS256"

def create_access_token(user_id: int, username: str, expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token."""
    if expires_delta is None:
        expires_delta = timedelta(hours=24)
    
    expire = datetime.utcnow() + expires_delta
    payload = {
        "sub": str(user_id),
        "username": username,
        "exp": expire
    }
    
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return token

def verify_access_token(token: str) -> Optional[dict]:
    """Verify JWT access token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.InvalidTokenError:
        return None

def get_user_from_token(token: str) -> Optional[tuple]:
    """Extract user info from token. Returns (user_id, username) or None."""
    payload = verify_access_token(token)
    if payload:
        return (int(payload.get("sub")), payload.get("username"))
    return None
