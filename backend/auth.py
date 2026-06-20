"""Lightweight authentication helpers — standard library only.

- Passwords are hashed with PBKDF2-HMAC-SHA256 + a per-user salt.
- Sessions use a compact HMAC-signed token (no external JWT library needed).
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time

from dotenv import load_dotenv

_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(_ROOT, ".env"))

SECRET_KEY = os.getenv("SECRET_KEY", "dev-insecure-secret-change-me")
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30  # 30 days
_PBKDF2_ROUNDS = 100_000


# ── Passwords ────────────────────────────────────────────────────
def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), _PBKDF2_ROUNDS)
    return salt, dk.hex()


def verify_password(password: str, salt: str, expected_hex: str) -> bool:
    _, candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, expected_hex)


# ── Tokens ───────────────────────────────────────────────────────
def _b64e(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _b64d(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def _sign(body: str) -> str:
    return _b64e(hmac.new(SECRET_KEY.encode(), body.encode(), hashlib.sha256).digest())


def create_token(user_id: str) -> str:
    payload = {"uid": user_id, "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    body = _b64e(json.dumps(payload).encode())
    return f"{body}.{_sign(body)}"


def verify_token(token: str) -> str | None:
    """Return the user id if the token is valid and unexpired, else None."""
    try:
        body, sig = token.split(".", 1)
        if not hmac.compare_digest(sig, _sign(body)):
            return None
        payload = json.loads(_b64d(body))
        if int(payload["exp"]) < time.time():
            return None
        return payload["uid"]
    except Exception:
        return None
