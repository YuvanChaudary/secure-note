import os
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2
import secrets

BACKEND_KEY = os.getenv("BACKEND_ENCRYPTION_KEY", "securenote-backend-key-2024").encode()[:32]

def derive_key(password: str, salt: bytes) -> bytes:
    """Derive encryption key using PBKDF2."""
    kdf = PBKDF2(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=100000,
        backend=default_backend()
    )
    return kdf.derive(password.encode())

def encrypt(plaintext: str, key: bytes = None) -> dict:
    """
    Encrypt plaintext using AES-256-GCM.
    Returns dict with ciphertext, iv, and tag (all base64-encoded).
    """
    if key is None:
        key = BACKEND_KEY
    
    iv = secrets.token_bytes(12)
    cipher = Cipher(
        algorithms.AES(key),
        modes.GCM(iv),
        backend=default_backend()
    )
    encryptor = cipher.encryptor()
    ciphertext = encryptor.update(plaintext.encode()) + encryptor.finalize()
    
    return {
        "ciphertext": ciphertext.hex(),
        "iv": iv.hex(),
        "tag": encryptor.tag.hex()
    }

def decrypt(ciphertext_hex: str, iv_hex: str, tag_hex: str, key: bytes = None) -> str:
    """
    Decrypt AES-256-GCM data.
    """
    if key is None:
        key = BACKEND_KEY
    
    ciphertext = bytes.fromhex(ciphertext_hex)
    iv = bytes.fromhex(iv_hex)
    tag = bytes.fromhex(tag_hex)
    
    cipher = Cipher(
        algorithms.AES(key),
        modes.GCM(iv, tag),
        backend=default_backend()
    )
    decryptor = cipher.decryptor()
    plaintext = decryptor.update(ciphertext) + decryptor.finalize()
    
    return plaintext.decode()
