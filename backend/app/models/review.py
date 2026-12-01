from datetime import datetime
from typing import List, Optional

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel


class Review(SQLModel, table=True):
    id: str = Field(primary_key=True)
    property_id: str = Field(foreign_key="property.id", index=True)
    agent_id: str = Field(foreign_key="user.id", index=True)
    customer_id: str = Field(foreign_key="user.id", index=True)
    inspection_id: Optional[str] = Field(default=None, foreign_key="inspection.id")
    transaction_id: Optional[str] = Field(default=None, foreign_key="transaction.id")
    rating: int = Field(ge=1, le=5)
    tags: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    comment: str = ""
    # pending_moderation | published | held | removed
    moderation_status: str = Field(default="pending_moderation", index=True)
    auto_flag_reason: Optional[str] = None
    moderation_notes: str = ""
    moderated_by_id: Optional[str] = Field(default=None, foreign_key="user.id")
    moderated_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class ReviewPromptState(SQLModel, table=True):
    """Tracks review prompt dismissals so we remind once and never nag."""

    id: str = Field(primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    property_id: str = Field(foreign_key="property.id", index=True)
    agent_id: str = Field(foreign_key="user.id", index=True)
    inspection_id: Optional[str] = Field(default=None, foreign_key="inspection.id", index=True)
    transaction_id: Optional[str] = Field(default=None, foreign_key="transaction.id", index=True)
    # after_viewing | after_closing | rebook_followup
    trigger_type: str = Field(default="after_viewing")
    dismiss_count: int = Field(default=0)
    remind_after: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ReviewDispute(SQLModel, table=True):
    id: str = Field(primary_key=True)
    review_id: str = Field(foreign_key="review.id", index=True)
    agent_id: str = Field(foreign_key="user.id", index=True)
    reason: str
    # open | kept | removed
    status: str = Field(default="open", index=True)
    resolution_notes: str = ""
    resolved_by_id: Optional[str] = Field(default=None, foreign_key="user.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
