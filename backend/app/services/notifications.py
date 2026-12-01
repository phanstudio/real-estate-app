import json
from pathlib import Path
from typing import Any, Dict, Optional
import urllib.error
import urllib.request

from sqlmodel import Session, select

from ..config import get_settings
from ..models.notification import Notification, NotificationDeliveryLog, PushDeviceToken
from ..models.user import User
from ..security import new_id

_firebase_initialized = False


def _ensure_firebase_app() -> bool:
    global _firebase_initialized
    if _firebase_initialized:
        return True
    settings = get_settings()
    if not settings.firebase_credentials_json:
        return False
    try:
        import firebase_admin  # type: ignore
        from firebase_admin import credentials  # type: ignore

        if not firebase_admin._apps:
            raw = settings.firebase_credentials_json.strip()
            if raw.startswith("{"):
                cred = credentials.Certificate(json.loads(raw))
            elif Path(raw).exists():
                cred = credentials.Certificate(raw)
            else:
                return False
            firebase_admin.initialize_app(cred)
        _firebase_initialized = True
        return True
    except Exception:
        return False


def _send_resend_email(to_email: str, subject: str, body: str) -> tuple[str, str]:
    settings = get_settings()
    if not settings.resend_api_key:
        return ("simulated", "REALESTATE_RESEND_API_KEY not configured; email logged only.")
    if not to_email:
        return ("skipped_unconfigured", "Recipient has no email address.")

    payload = json.dumps(
        {
            "from": settings.resend_from_email,
            "to": [to_email],
            "subject": subject,
            "text": body,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {settings.resend_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            resp_body = resp.read().decode("utf-8", errors="ignore")
            return ("sent", resp_body[:400])
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        return ("failed", f"HTTP {exc.code}: {err_body[:300]}")
    except Exception as exc:
        return ("failed", str(exc)[:300])


def _send_fcm_push(
    session: Session,
    user_id: str,
    title: str,
    body: str,
    target_route: str,
) -> tuple[str, str]:
    tokens = [
        row.token
        for row in session.exec(
            select(PushDeviceToken).where(PushDeviceToken.user_id == user_id)
        ).all()
    ]
    if not tokens:
        return ("skipped_unconfigured", "No registered FCM web device tokens for user.")
    if not _ensure_firebase_app():
        return ("simulated", f"FCM credentials not configured; would push to {len(tokens)} device(s).")
    try:
        from firebase_admin import messaging  # type: ignore

        message = messaging.MulticastMessage(
            tokens=tokens,
            notification=messaging.Notification(title=title, body=body),
            webpush=messaging.WebpushConfig(
                fcm_options=messaging.WebpushFCMOptions(link=target_route)
            ),
            data={"target_route": target_route},
        )
        batch = messaging.send_each_for_multicast(message)
        return (
            "sent" if batch.success_count > 0 else "failed",
            f"success={batch.success_count}, failure={batch.failure_count}",
        )
    except Exception as exc:
        return ("failed", str(exc)[:300])


def notify_user(
    session: Session,
    *,
    user: User,
    category: str,
    title: str,
    body: str,
    target_route: str = "/",
    send_push: bool = True,
    send_email: bool = False,
    metadata: Optional[Dict[str, Any]] = None,
) -> Notification:
    """Persists an in-app notification and dispatches FCM Web Push & Resend Email (no SMS) with delivery logging."""
    notif = Notification(
        id=new_id(),
        user_id=user.id,
        category=category,
        title=title,
        body=body,
        target_route=target_route,
        metadata_json=metadata or {},
        is_read=False,
    )
    session.add(notif)
    session.flush()

    session.add(
        NotificationDeliveryLog(
            id=new_id(),
            notification_id=notif.id,
            channel="in_app",
            recipient=user.id,
            status="sent",
            provider_response="stored",
        )
    )

    if send_push:
        p_status, p_resp = _send_fcm_push(session, user.id, title, body, target_route)
        session.add(
            NotificationDeliveryLog(
                id=new_id(),
                notification_id=notif.id,
                channel="fcm_push",
                recipient=user.id,
                status=p_status,
                provider_response=p_resp,
            )
        )

    if send_email:
        e_status, e_resp = _send_resend_email(user.email, title, body)
        session.add(
            NotificationDeliveryLog(
                id=new_id(),
                notification_id=notif.id,
                channel="email_resend",
                recipient=user.email,
                status=e_status,
                provider_response=e_resp,
            )
        )

    return notif
