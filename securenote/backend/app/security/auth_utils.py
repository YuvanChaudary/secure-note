"""Authentication utilities for SecureNote."""

import bcrypt
import jwt
import os
from datetime import datetime, timedelta
from typing import Optional, Tuple


# Configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY", "securenote-jwt-secret-key-2024-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = int(os.getenv("ACCESS_TOKEN_EXPIRE_HOURS", 24))


def hash_password(password: str) -> str:
    """
    Hash password using bcrypt.
    
    Args:
        password: Plain text password
        
    Returns:
        Hashed password string (bcrypt)
        
    Time Complexity: O(1) - constant bcrypt rounds (cost factor)
    """
    salt = bcrypt.gensalt(rounds=12)
    password_hash = bcrypt.hashpw(password.encode("utf-8"), salt)
    return password_hash.decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    """
    Verify plain text password against bcrypt hash.
    
    Args:
        password: Plain text password
        password_hash: Hashed password from database
        
    Returns:
        True if password matches, False otherwise
        
    Time Complexity: O(1) - constant bcrypt rounds
    """
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except Exception:
        return False


def create_access_token(
    user_id: int,
    username: str,
    expires_delta: Optional[timedelta] = None
) -> str:
    """
    Create JWT access token with expiry.
    
    Args:
        user_id: User ID to encode in token
        username: Username to encode in token
        expires_delta: Custom expiry duration (defaults to 24 hours)
        
    Returns:
        JWT token string
        
    Time Complexity: O(1) - constant JWT encoding
    """
    if expires_delta is None:
        expires_delta = timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    
    expire = datetime.utcnow() + expires_delta
    payload = {
        "sub": str(user_id),
        "username": username,
        "exp": expire,
        "iat": datetime.utcnow()
    }
    
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return token


def verify_access_token(token: str) -> Optional[dict]:
    """
    Verify JWT access token and return payload.
    
    Args:
        token: JWT token string
        
    Returns:
        Token payload dict if valid, None otherwise
        
    Time Complexity: O(1) - constant JWT decoding
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        # Token has expired
        return None
    except jwt.InvalidTokenError:
        # Token is malformed or invalid
        return None


def extract_token_from_header(auth_header: Optional[str]) -> Optional[str]:
    """
    Extract Bearer token from Authorization header.
    
    Args:
        auth_header: Authorization header value
        
    Returns:
        Token string if valid Bearer token, None otherwise
        
    Time Complexity: O(1) - string splitting
    """
    if not auth_header:
        return None
    
    parts = auth_header.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    
    return parts[1]


def get_user_from_token(token: str) -> Optional[Tuple[int, str]]:
    """
    Extract user info from JWT token.
    
    Args:
        token: JWT token string
        
    Returns:
        Tuple of (user_id, username) if valid, None otherwise
        
    Time Complexity: O(1) - constant JWT decoding
    """
    payload = verify_access_token(token)
    if not payload:
        return None
    
    try:
        user_id = int(payload.get("sub"))
        username = payload.get("username")
        if not username:
            return None
        return (user_id, username)
    except (ValueError, TypeError):
        return None
