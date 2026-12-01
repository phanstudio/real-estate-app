from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel

from .auth import UserSummary
from .deal import PropertyTiny


class InquiryCreate(SQLModel):
    property_id: str
    initial_message: str


class InquiryMessageCreate(SQLModel):
    content: str


class InquiryMessageRead(SQLModel):
    id: str
    thread_id: str
    sender_id: str
    sender_name: str
    sender_role: str
    content: str
    sent_at: datetime


class InquiryThreadRead(SQLModel):
    id: str
    property_id: str
    customer_id: str
    agent_or_landlord_id: str
    subject: str
    updated_at: datetime
    property: Optional[PropertyTiny] = None
    customer: Optional[UserSummary] = None
    partner: Optional[UserSummary] = None
    last_message: Optional[str] = None
