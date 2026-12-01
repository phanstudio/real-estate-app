from datetime import datetime
from typing import Any, Dict, Optional

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel


class Notification(SQLModel, table=True):
    id: str = Field(primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    # cancellation | rebook | review_prompt | search_alert | ops | deal
    category: str = Field(default="deal", index=True)
    title: str
    body: str
    target_route: str = "/"
    metadata_json: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    is_read: bool = Field(default=False, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class NotificationDeliveryLog(SQLModel, table=True):
    id: str = Field(primary_key=True)
    notification_id: str = Field(foreign_key="notification.id", index=True)
    # in_app | fcm_push | email_resend
    channel: str = Field(index=True)
    recipient: str = ""
    # sent | simulated | skipped_unconfigured | failed
    status: str = Field(default="sent", index=True)
    provider_response: str = ""
    created_at: datetime = Field(default_factory=datetime.utcnow)


class PushDeviceToken(SQLModel, table=True):
    id: str = Field(primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    token: str = Field(index=True, unique=True)
    device_label: str = "web"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_seen_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
