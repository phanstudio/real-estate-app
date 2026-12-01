from datetime import datetime, timedelta
import secrets
from typing import Optional

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from sqlmodel import Session, select
import ulid

from .models.user import UserSession

_hasher = PasswordHasher()
SESSION_TTL_DAYS = 14


def new_id() -> str:
    return ulid.new().str


def hash_password(raw_password: str) -> str:
    return _hasher.hash(raw_password)


def verify_password(raw_password: str, password_hash: str) -> bool:
    if not password_hash:
        return False
    try:
        return _hasher.verify(password_hash, raw_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def issue_token(session: Session, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    record = UserSession(
        token=token,
        user_id=user_id,
        expires_at=datetime.utcnow() + timedelta(days=SESSION_TTL_DAYS),
    )
    session.add(record)
    session.commit()
    return token


def resolve_token(session: Session, token: Optional[str]) -> Optional[str]:
    if not token:
        return None
    record = session.exec(
        select(UserSession).where(UserSession.token == token)
    ).first()
    if not record:
        return None
    if record.expires_at < datetime.utcnow():
        session.delete(record)
        session.commit()
        return None
    return record.user_id


def revoke_token(session: Session, token: str) -> None:
    record = session.exec(
        select(UserSession).where(UserSession.token == token)
    ).first()
    if record:
        session.delete(record)
        session.commit()
