import secrets
from typing import Dict, Optional

from passlib.context import CryptContext

# Argon2id via passlib - the current recommended password hashing scheme
# (winner of the Password Hashing Competition, resistant to GPU/ASIC
# cracking). `deprecated="auto"` means if the scheme list below ever
# changes, passlib will transparently re-hash on next successful login.
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# Bearer session tokens: token -> employee_id, held in-process.
# secrets.token_urlsafe(32) is a cryptographically secure random token,
# which is fine for the token itself - but this store resets on restart
# and doesn't scale past one process. Back it with Redis/a DB table
# (e.g. keyed on a hash of the token, with an expiry) for anything
# longer-lived or multi-instance.
_SESSIONS: Dict[str, str] = {}


def hash_password(raw_password: str) -> str:
    return pwd_context.hash(raw_password)


def verify_password(raw_password: str, password_hash: str) -> bool:
    return pwd_context.verify(raw_password, password_hash)


def issue_token(employee_id: str) -> str:
    token = secrets.token_urlsafe(32)
    _SESSIONS[token] = employee_id
    return token


def resolve_token(token: Optional[str]) -> Optional[str]:
    if not token:
        return None
    return _SESSIONS.get(token)


def revoke_token(token: str) -> None:
    _SESSIONS.pop(token, None)
