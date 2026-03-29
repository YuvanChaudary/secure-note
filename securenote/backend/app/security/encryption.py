"""AES-256-GCM encryption utilities for secure internal data handling."""

import base64
import os
from hashlib import sha256

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# AES-256 requires exactly 32 bytes.
# We derive a deterministic 32-byte key from env input using SHA-256.
_RAW_KEY_MATERIAL = os.getenv(
    "SECURE_LOG_ENCRYPTION_KEY",
    "securenote-enterprise-fallback-key-change-in-production",
).encode("utf-8")
_ENCRYPTION_KEY = sha256(_RAW_KEY_MATERIAL).digest()


def encrypt_data(plaintext: str) -> str:
    """
    Encrypt text using AES-256-GCM with a random 96-bit IV.

    Returns a base64 token containing IV + ciphertext_with_tag.
    """
    if not isinstance(plaintext, str):
        raise TypeError("plaintext must be a string")

    aesgcm = AESGCM(_ENCRYPTION_KEY)
    iv = os.urandom(12)  # NIST-recommended 96-bit IV for GCM
    ciphertext_with_tag = aesgcm.encrypt(iv, plaintext.encode("utf-8"), None)

    payload = iv + ciphertext_with_tag
    return base64.b64encode(payload).decode("utf-8")


def decrypt_data(ciphertext: str) -> str:
    """
    Decrypt a base64 token produced by encrypt_data.

    The input format is: base64(IV + ciphertext_with_tag).
    """
    if not isinstance(ciphertext, str):
        raise TypeError("ciphertext must be a string")

    try:
        payload = base64.b64decode(ciphertext.encode("utf-8"), validate=True)
    except Exception as exc:
        raise ValueError("ciphertext is not valid base64") from exc

    # Minimum payload: 12-byte IV + 16-byte GCM tag, even for empty plaintext.
    if len(payload) < 28:
        raise ValueError("ciphertext payload is too short")

    iv = payload[:12]
    ciphertext_with_tag = payload[12:]

    aesgcm = AESGCM(_ENCRYPTION_KEY)
    try:
        plaintext_bytes = aesgcm.decrypt(iv, ciphertext_with_tag, None)
    except Exception as exc:
        raise ValueError("ciphertext authentication failed") from exc

    return plaintext_bytes.decode("utf-8")
