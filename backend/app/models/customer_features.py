from datetime import datetime
from typing import Any, Dict

from sqlalchemy import Column, JSON, UniqueConstraint
from sqlmodel import Field, SQLModel


class SavedProperty(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("user_id", "property_id", name="uq_saved_user_property"),)

    id: str = Field(primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    property_id: str = Field(foreign_key="property.id", index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class SearchAlert(SQLModel, table=True):
    id: str = Field(primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    label: str = ""
    filters_json: Dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    is_active: bool = Field(default=True, index=True)
    last_matched_at: datetime | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
