"""AES-256 encryption utilities for PHI (Protected Health Information) fields."""

import base64
import os

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from app.core.config import get_settings


def _get_key() -> bytes:
    """Derive 32-byte AES key from configured encryption key."""
    key = get_settings().encryption_key.encode()
    # Pad or truncate to 32 bytes for AES-256
    return key.ljust(32, b"\0")[:32]


def encrypt_phi(plaintext: str) -> str:
    """Encrypt a PHI string using AES-256-GCM. Returns base64-encoded ciphertext."""
    if not plaintext:
        return ""
    key = _get_key()
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)  # 96-bit nonce for GCM
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode(), None)
    # Prepend nonce to ciphertext for decryption
    return base64.b64encode(nonce + ciphertext).decode()


def decrypt_phi(encrypted: str) -> str:
    """Decrypt a base64-encoded AES-256-GCM ciphertext back to plaintext."""
    if not encrypted:
        return ""
    key = _get_key()
    aesgcm = AESGCM(key)
    raw = base64.b64decode(encrypted)
    nonce = raw[:12]
    ciphertext = raw[12:]
    return aesgcm.decrypt(nonce, ciphertext, None).decode()
