from datetime import datetime

from sqlmodel import Field, SQLModel


class InquiryThread(SQLModel, table=True):
    id: str = Field(primary_key=True)
    property_id: str = Field(foreign_key="property.id", index=True)
    customer_id: str = Field(foreign_key="user.id", index=True)
    agent_or_landlord_id: str = Field(foreign_key="user.id", index=True)
    subject: str = ""
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class InquiryMessage(SQLModel, table=True):
    id: str = Field(primary_key=True)
    thread_id: str = Field(foreign_key="inquirythread.id", index=True)
    sender_id: str = Field(foreign_key="user.id")
    content: str
    sent_at: datetime = Field(default_factory=datetime.utcnow)
