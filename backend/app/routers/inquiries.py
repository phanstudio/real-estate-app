from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlmodel import Session, or_, select

from ..database import engine, get_session
from ..models.chat import InquiryMessage, InquiryThread
from ..models.property import Property
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.chat import (
    InquiryCreate,
    InquiryMessageCreate,
    InquiryMessageRead,
    InquiryThreadRead,
)
from ..security import new_id, resolve_token
from ..services.hydrators import load_properties_map, load_users_map, to_property_tiny, to_user_summary
from ..ws_manager import manager

router = APIRouter(tags=["inquiries"])


def _hydrate_threads(session: Session, threads: list[InquiryThread]) -> list[InquiryThreadRead]:
    props = load_properties_map(session, (t.property_id for t in threads))
    uid_set = set()
    for t in threads:
        uid_set.update([t.customer_id, t.agent_or_landlord_id])
    users = load_users_map(session, uid_set)
    result = []
    for t in threads:
        last_msg = session.exec(
            select(InquiryMessage)
            .where(InquiryMessage.thread_id == t.id)
            .order_by(InquiryMessage.sent_at.desc())
        ).first()
        result.append(
            InquiryThreadRead(
                id=t.id,
                property_id=t.property_id,
                customer_id=t.customer_id,
                agent_or_landlord_id=t.agent_or_landlord_id,
                subject=t.subject,
                updated_at=t.updated_at,
                property=to_property_tiny(props.get(t.property_id)),
                customer=to_user_summary(users.get(t.customer_id)),
                partner=to_user_summary(users.get(t.agent_or_landlord_id)),
                last_message=last_msg.content if last_msg else None,
            )
        )
    return result


def _hydrate_messages(session: Session, messages: list[InquiryMessage]) -> list[InquiryMessageRead]:
    users = load_users_map(session, (m.sender_id for m in messages))
    return [
        InquiryMessageRead(
            id=m.id,
            thread_id=m.thread_id,
            sender_id=m.sender_id,
            sender_name=users[m.sender_id].name if m.sender_id in users else "User",
            sender_role=users[m.sender_id].role if m.sender_id in users else "customer",
            content=m.content,
            sent_at=m.sent_at,
        )
        for m in messages
    ]


@router.get("/api/inquiries", response_model=List[InquiryThreadRead])
def list_inquiries(
    user: User = Depends(require_permission("chat.access")),
    session: Session = Depends(get_session),
):
    if user.role == "admin":
        stmt = select(InquiryThread).order_by(InquiryThread.updated_at.desc())
    else:
        stmt = (
            select(InquiryThread)
            .where(
                or_(
                    InquiryThread.customer_id == user.id,
                    InquiryThread.agent_or_landlord_id == user.id,
                )
            )
            .order_by(InquiryThread.updated_at.desc())
        )
    return _hydrate_threads(session, session.exec(stmt).all())


@router.post("/api/inquiries", response_model=InquiryThreadRead, status_code=201)
def start_or_get_inquiry(
    payload: InquiryCreate,
    user: User = Depends(require_permission("chat.access")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, payload.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")

    partner_id = prop.agent_id or prop.landlord_id or prop.created_by_id
    existing = session.exec(
        select(InquiryThread).where(
            InquiryThread.property_id == prop.id,
            InquiryThread.customer_id == user.id,
        )
    ).first()

    now = datetime.utcnow()
    if existing:
        thread = existing
    else:
        thread = InquiryThread(
            id=new_id(),
            property_id=prop.id,
            customer_id=user.id,
            agent_or_landlord_id=partner_id,
            subject=f"Inquiry: {prop.title}",
            updated_at=now,
        )
        session.add(thread)

    if payload.initial_message.strip():
        msg = InquiryMessage(
            id=new_id(),
            thread_id=thread.id,
            sender_id=user.id,
            content=payload.initial_message.strip(),
            sent_at=now,
        )
        thread.updated_at = now
        session.add(msg)

    session.commit()
    session.refresh(thread)
    return _hydrate_threads(session, [thread])[0]


@router.get("/api/inquiries/{thread_id}/messages", response_model=List[InquiryMessageRead])
def list_messages(
    thread_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    thread = session.get(InquiryThread, thread_id)
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    if user.role != "admin" and user.id not in {thread.customer_id, thread.agent_or_landlord_id}:
        raise HTTPException(status_code=403, detail="Not authorized to read this thread")
    msgs = session.exec(
        select(InquiryMessage)
        .where(InquiryMessage.thread_id == thread_id)
        .order_by(InquiryMessage.sent_at.asc())
    ).all()
    return _hydrate_messages(session, msgs)


@router.post("/api/inquiries/{thread_id}/messages", response_model=InquiryMessageRead, status_code=201)
async def send_message(
    thread_id: str,
    payload: InquiryMessageCreate,
    user: User = Depends(require_permission("chat.access")),
    session: Session = Depends(get_session),
):
    thread = session.get(InquiryThread, thread_id)
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    if user.role != "admin" and user.id not in {thread.customer_id, thread.agent_or_landlord_id}:
        raise HTTPException(status_code=403, detail="Not authorized to post to this thread")
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Message content cannot be empty")

    now = datetime.utcnow()
    msg = InquiryMessage(
        id=new_id(),
        thread_id=thread.id,
        sender_id=user.id,
        content=payload.content.strip(),
        sent_at=now,
    )
    thread.updated_at = now
    session.add(msg)
    session.add(thread)
    session.commit()
    session.refresh(msg)

    hydrated = _hydrate_messages(session, [msg])[0]
    await manager.broadcast(thread.id, hydrated.model_dump(mode="json"))
    return hydrated


@router.websocket("/ws/inquiries/{thread_id}")
async def inquiry_socket(websocket: WebSocket, thread_id: str, token: str | None = None):
    with Session(engine) as session:
        user_id = resolve_token(session, token)
        user = session.get(User, user_id) if user_id else None
        thread = session.get(InquiryThread, thread_id)
        if (
            not user
            or not thread
            or (user.role != "admin" and user.id not in {thread.customer_id, thread.agent_or_landlord_id})
        ):
            await websocket.close(code=4401)
            return
        sender_id = user.id

    await manager.connect(thread_id, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            content = str(data.get("content", "")).strip()
            if not content:
                continue
            with Session(engine) as session:
                now = datetime.utcnow()
                msg = InquiryMessage(
                    id=new_id(),
                    thread_id=thread_id,
                    sender_id=sender_id,
                    content=content,
                    sent_at=now,
                )
                thread = session.get(InquiryThread, thread_id)
                if thread:
                    thread.updated_at = now
                    session.add(thread)
                session.add(msg)
                session.commit()
                session.refresh(msg)
                hydrated = _hydrate_messages(session, [msg])[0]
            await manager.broadcast(thread_id, hydrated.model_dump(mode="json"))
    except WebSocketDisconnect:
        manager.disconnect(thread_id, websocket)
