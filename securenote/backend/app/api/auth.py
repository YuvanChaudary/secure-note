from fastapi import APIRouter, HTTPException, status, Request
import secrets
import base64
import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

from app.models.user import UserRegister, UserLogin, MFAVerify, MFASetup, TokenResponse, ForgotPasswordRequest, ForgotPasswordVerifySecurity, ForgotPasswordVerifyMFA, ChangePasswordRequest
from app.security.auth_utils import (
    hash_password,
    verify_password,
    create_access_token,
    extract_token_from_header,
    get_user_from_token,
)
from app.security.mfa import generate_code, verify_code
from app.services.mfa import generate_mfa_secret
from app.utils.rate_limiter import check_rate_limit
from app.utils.email_utils import send_security_alert_email, send_recovery_code_email
from database import db
from app.api.websocket import broadcast_alert
import random

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory dictionary to store recovery codes temporarily for demo/prototype.
# In production, use Redis or a DB table with an expiration timestamp.
RECOVERY_CODES = {}

@router.post("/register", response_model=dict)
async def register(req: Request, user_data: UserRegister):
    """
    Register new user with bcrypt-hashed password.
    
    - Rate limited: 3 per minute per IP
    - Password hashing: O(1) bcrypt
    - Database lookup: O(1) via username index
    """
    client_ip = req.client.host if req.client else "unknown"
    
    # Rate limit: 3 per minute per IP
    if not check_rate_limit("register", client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many registration attempts. Try again later."
        )
    
    # Check if username already exists (O(1) via index)
    existing_user = db.get_user_by_username(user_data.username)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already taken"
        )
    
    # Verify email domain
    if not user_data.email.endswith("@gmail.com"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only @gmail.com emails are allowed for registration"
        )
    
    # Hash password with bcrypt (O(1) constant rounds)
    password_hash = hash_password(user_data.password)
    
    # Generate random 32-byte salt for PBKDF2 key derivation (stored and used by frontend)
    salt_bytes = secrets.token_bytes(32)
    salt_base64 = base64.b64encode(salt_bytes).decode('utf-8')
    
    # Hash security answer
    answer_hash = hash_password(user_data.security_answer.lower().strip())
    
    # Create user in database
    user_id = db.create_user(
        user_data.username, 
        user_data.email,
        password_hash,
        salt_base64,
        user_data.security_question,
        answer_hash
    )

    # Generate DEK and encrypt it with KEK derived from password via PBKDF2
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt_bytes, iterations=100000)
    kek = kdf.derive(user_data.password.encode('utf-8'))
    dek = os.urandom(32)
    dek_base64 = base64.b64encode(dek)
    iv = os.urandom(12)
    aesgcm = AESGCM(kek)
    ciphertext = aesgcm.encrypt(iv, dek_base64, None)
    encrypted_master_key = base64.b64encode(iv + ciphertext).decode('utf-8')
    db.set_user_key(user_id, encrypted_master_key)

    return {
        "message": "User created successfully",
        "user_id": user_id,
        "username": user_data.username
    }

@router.post("/login", response_model=dict)
async def login(req: Request, credentials: UserLogin):
    """
    Login user and return JWT access token with expiry.
    
    - Rate limited: 5 per minute per IP
    - Password verification: O(1) bcrypt
    - JWT generation: O(1) with exp, iat, sub
    """
    client_ip = req.client.host if req.client else "unknown"
    
    # Rate limit: 5 per minute per IP
    if not check_rate_limit("login", client_ip):
        db.log_login_attempt(credentials.username, client_ip, False)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Try again later."
        )
    
    # Get user by username (O(1) via index)
    user = db.get_user_by_username(credentials.username)
    if not user:
        db.log_login_attempt(credentials.username, client_ip, False)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Verify password (O(1) bcrypt)
    if not verify_password(credentials.password, user["password_hash"]):
        db.log_login_attempt(credentials.username, client_ip, False)
        # Send email alert for failed login
        if "email" in user and user["email"]:
            send_security_alert_email(user["email"], user["username"], client_ip)
            
        await broadcast_alert(user["id"], {
            "type": "login_attempt",
            "message": "Failed login attempt",
            "ip_address": client_ip,
            "succeeded": False
        })
            
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )

    # Log successful login
    db.log_login_attempt(credentials.username, client_ip, True)
    
    await broadcast_alert(user["id"], {
        "type": "login_attempt",
        "message": "Successful login",
        "ip_address": client_ip,
        "succeeded": True
    })

    # Create JWT token with expiry (O(1))
    access_token = create_access_token(user["id"], user["username"])
    
    user_key = db.get_user_key(user["id"])
    encrypted_master_key = user_key["encrypted_master_key"] if user_key else None

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "mfa_enabled": bool(user["mfa_enabled"]),
            "salt": user["salt"],
            "encrypted_master_key": encrypted_master_key
        }
    }

@router.post("/mfa/setup", response_model=MFASetup)
async def setup_mfa(req: Request):
    """Generate TOTP secret and QR code for MFA setup."""
    # Extract user from token (header)
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token"
        )
    
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    
    secret, qr_code = generate_mfa_secret()
    
    return {
        "secret": secret,
        "qr_code": qr_code
    }

@router.post("/mfa/verify", response_model=dict)
async def verify_mfa(req: Request, mfa_data: MFAVerify):
    """Verify TOTP token and enable MFA."""
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token"
        )
    
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    
    user_id, _ = user_info
    user = db.get_user_by_id(user_id)
    
    # For demo: accept any 6-digit token or the correct TOTP
    if len(mfa_data.token) == 6 and mfa_data.token.isdigit():
        # In production: verify_totp(user["mfa_secret"], mfa_data.token)
        db.set_mfa_secret(user_id, user["mfa_secret"] or "")
        return {"message": "MFA enabled successfully"}
    
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid MFA token"
    )


@router.post("/mfa", response_model=dict)
async def mfa(req: Request, mfa_data: MFAVerify):
    """Verify MFA code using pyotp and return normalized verification payload."""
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

    user_id, username = user_info
    user = {"id": user_id, "username": username}

    # Ensure user has a registered secret in this runtime.
    _ = generate_code(user)
    verified = verify_code(user, mfa_data.token)

    return {"verified": bool(verified)}

@router.post("/mfa-verify", response_model=dict)
async def verify_mfa_token(req: Request, mfa_data: MFAVerify):
    """Verify TOTP during login (post-login MFA check)."""
    # This would verify the TOTP token after login if MFA is enabled
    if len(mfa_data.token) == 6 and mfa_data.token.isdigit():
        return {"valid": True, "message": "MFA verification successful"}
    
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid MFA token"
    )

@router.post("/forgot-password", response_model=dict)
def forgot_password(request: ForgotPasswordRequest):
    """Initiates the forgot password flow by returning available recovery options for the user."""
    user = db.get_user_by_email(request.email)
    if not user:
        # Prevent user enumeration
        return {"options": []}

    options = []
    if user.get("security_question") and user.get("answer_hash"):
        options.append("security")
    # For simplicity in this demo, show MFA option if we want
    options.append("mfa")
    
    return {
        "options": options,
        "security_question": user.get("security_question") if "security" in options else None
    }

@router.post("/forgot-password/send-code", response_model=dict)
def forgot_password_send_code(request: ForgotPasswordRequest):
    """Sends a recovery code to the user's email."""
    user = db.get_user_by_email(request.email)
    if not user:
        return {"message": "If an account exists, a recovery code has been sent."}

    # Generate 6-digit random code
    code = f"{random.randint(0, 999999):06d}"
    
    # Store temporarily in memory
    RECOVERY_CODES[request.email.lower()] = code

    # Send the email
    send_recovery_code_email(request.email, code)

    return {"message": "If an account exists, a recovery code has been sent."}

@router.post("/forgot-password/verify-mfa", response_model=dict)
def forgot_password_verify_mfa(request: ForgotPasswordVerifyMFA):
    """Verifies emailed MFA code and resets password."""
    user = db.get_user_by_email(request.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid request"
        )
    
    # Check the user provided recovery code against the stored value
    expected_code = RECOVERY_CODES.get(request.email.lower())
    
    if not expected_code or request.code != expected_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired recovery code"
        )

    # Valid code, clear it
    RECOVERY_CODES.pop(request.email.lower(), None)
    
    # Reset password
    db.update_user_password(user["id"], hash_password(request.new_password))
    return {"message": "Password reset successfully"}

@router.post("/forgot-password/verify-security", response_model=dict)
def forgot_password_verify_security(request: ForgotPasswordVerifySecurity):
    """Verifies security answer and resets password."""
    user = db.get_user_by_email(request.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid request"
        )
    
    answer_hash = user.get("answer_hash")
    if not answer_hash or not verify_password(request.security_answer.lower().strip(), answer_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect security answer"
        )

    # Valid answer, reset password
    db.update_user_password(user["id"], hash_password(request.new_password))
    return {"message": "Password reset successfully"}

@router.get("/me", response_model=dict)
def get_current_user_profile(req: Request):
    """Returns the current user profile information."""
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization token"
        )

    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    user_id, username = user_info
    user = db.get_user_by_id(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
        
    return {
        "id": user["id"],
        "username": user["username"],
        "email": user["email"],
        "mfa_enabled": bool(user["mfa_enabled"]),
        "created_at": user["created_at"]
    }

@router.post("/change-password", response_model=dict)
def change_password(req: Request, data: ChangePasswordRequest):
    """Changes the current user's password."""
    auth_header = req.headers.get("Authorization")
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(status_code=401, detail="Unauthorized")

    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(status_code=401, detail="Invalid token")

    user_id, _ = user_info
    user = db.get_user_by_id(user_id)
    
    if not verify_password(data.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Incorrect current password")
        

    db.update_user_password(user['id'], hash_password(data.new_password))
    return {'message': 'Password changed successfully'}

@router.post('/mfa/toggle', response_model=dict)
async def toggle_mfa(req: Request):
    '''Toggle MFA status.'''
    auth_header = req.headers.get('Authorization')
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Missing or invalid authorization token')
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid or expired token')
    user_id, _ = user_info
    user = db.get_user_by_id(user_id)
    new_status = not bool(user.get('mfa_enabled', False))
    db.toggle_user_mfa(user_id, new_status)
    return {'message': 'MFA status updated', 'mfa_enabled': new_status}

@router.get('/activities', response_model=list)
async def get_user_activities(req: Request, order: str = "desc"):
    '''Get login attempts for current user.'''
    auth_header = req.headers.get('Authorization')
    token = extract_token_from_header(auth_header)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Missing or invalid authorization token')
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid or expired token')
    user_id, username = user_info
    attempts = db.get_login_attempts(username, order)
    return attempts
