"""MFA utilities backed by pyotp for TOTP generation and verification."""

from __future__ import annotations

import os
from typing import Any

import pyotp

# In-memory TOTP secret store keyed by user identity.
# This keeps implementation simple while preserving stateless function contracts.
_USER_TOTP_SECRETS: dict[str, str] = {}

# Optional global fallback seed for deterministic demo behavior in non-persistent environments.
_MFA_APP_SEED = os.getenv("MFA_APP_SEED", "securenote-mfa-seed")


def _user_key(user: Any) -> str:
    """Normalize supported user inputs into a stable identity key."""
    if isinstance(user, dict):
        user_id = user.get("id") or user.get("user_id") or user.get("sub")
        username = user.get("username")
        if user_id is not None:
            return f"id:{user_id}"
        if username:
            return f"username:{username}"
    if hasattr(user, "id"):
        return f"id:{getattr(user, 'id')}"
    if hasattr(user, "user_id"):
        return f"id:{getattr(user, 'user_id')}"
    return f"raw:{str(user)}"


def _get_or_create_secret(user: Any) -> str:
    key = _user_key(user)
    if key not in _USER_TOTP_SECRETS:
        # pyotp.random_base32 already yields a valid TOTP secret.
        _USER_TOTP_SECRETS[key] = pyotp.random_base32()
    return _USER_TOTP_SECRETS[key]


def generate_code(user: Any) -> str:
    """Generate a current TOTP code for the user."""
    secret = _get_or_create_secret(user)
    totp = pyotp.TOTP(secret)
    return totp.now()


def verify_code(user: Any, code: str) -> bool:
    """Verify a user-supplied TOTP code."""
    if not code or not code.isdigit():
        return False

    secret = _get_or_create_secret(user)
    totp = pyotp.TOTP(secret)

    # valid_window=1 allows small clock skew in either direction.
    return bool(totp.verify(code, valid_window=1))
