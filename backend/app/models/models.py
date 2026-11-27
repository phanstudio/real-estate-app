from datetime import date, datetime
from typing import List, Optional

from sqlalchemy import Column, JSON
from sqlmodel import Field, SQLModel


class Region(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    code: str
    country: str
    timezone: str  # IANA timezone, e.g. "Africa/Lagos"
    lead_id: Optional[str] = Field(default=None, foreign_key="employee.id")


class Employee(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    email: str
    role: str  # job title, e.g. "Backend Engineer"
    access_role: str = Field(default="employee")  # RBAC role: super_admin | admin | manager | employee
    password_hash: str = Field(default="")
    assignment: str  # free-text current focus, kept for quick display
    region_id: str = Field(foreign_key="region.id")
    status: str = Field(default="active")  # active | deployed | on_leave | offline
    stack: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    joined_date: date


class EmployeePublic(SQLModel):
    """What the API actually returns for an employee - never password_hash."""

    id: str
    name: str
    email: str
    role: str
    access_role: str
    assignment: str
    region_id: str
    status: str
    stack: List[str]
    joined_date: date


class EmployeeUpdate(SQLModel):
    region_id: Optional[str] = None
    status: Optional[str] = None
    assignment: Optional[str] = None


class Project(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    description: str
    client: Optional[str] = None
    status: str = Field(default="active")  # active | on_hold | completed
    member_ids: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: date = Field(default_factory=date.today)


class ProjectCreate(SQLModel):
    name: str
    description: str
    client: Optional[str] = None
    member_ids: List[str] = []


class ProjectUpdate(SQLModel):
    name: Optional[str] = None
    description: Optional[str] = None
    client: Optional[str] = None
    status: Optional[str] = None
    member_ids: Optional[List[str]] = None


class Task(SQLModel, table=True):
    id: str = Field(primary_key=True)
    project_id: str = Field(foreign_key="project.id")
    title: str
    description: str = ""
    status: str = Field(default="todo")  # todo | in_progress | completed
    priority: str = Field(default="medium")  # low | medium | high | urgent
    assignee_id: Optional[str] = Field(default=None, foreign_key="employee.id")
    due_date: Optional[date] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class TaskCreate(SQLModel):
    project_id: str
    title: str
    description: str = ""
    status: str = "todo"
    priority: str = "medium"
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskUpdate(SQLModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class Post(SQLModel, table=True):
    """A lightweight social post/snippet an employee shares - the community feed."""

    id: str = Field(primary_key=True)
    author_id: str = Field(foreign_key="employee.id")
    content: str
    link_url: Optional[str] = None
    image_url: Optional[str] = None  # http(s) URL or a data: URI for an uploaded image
    tags: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    liked_by: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class PostCreate(SQLModel):
    content: str
    link_url: Optional[str] = None
    image_url: Optional[str] = None
    tags: List[str] = []


class ChatChannel(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    kind: str = Field(default="team")  # team | region | direct


class ChatMessage(SQLModel, table=True):
    id: str = Field(primary_key=True)
    channel_id: str = Field(foreign_key="chatchannel.id")
    sender_id: str = Field(foreign_key="employee.id")
    content: str
    sent_at: datetime = Field(default_factory=datetime.utcnow)


class MessageCreate(SQLModel):
    sender_id: str
    content: str


class LoginRequest(SQLModel):
    email: str
    password: str


class LoginResponse(SQLModel):
    token: str
    user: EmployeePublic
