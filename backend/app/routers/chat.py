import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect
from sqlmodel import Session, select

from ..auth import get_current_employee
from ..database import engine, get_session
from ..models.models import ChatChannel, ChatMessage, Employee, MessageCreate
from ..security import resolve_token
from ..ws_manager import manager

router = APIRouter(tags=["chat"])


@router.get("/api/chat/channels", response_model=List[ChatChannel])
def list_channels(
    session: Session = Depends(get_session),
    current: Employee = Depends(get_current_employee),
):
    return session.exec(select(ChatChannel)).all()


@router.get("/api/chat/channels/{channel_id}/messages", response_model=List[ChatMessage])
def get_channel_messages(
    channel_id: str,
    session: Session = Depends(get_session),
    current: Employee = Depends(get_current_employee),
):
    query = select(ChatMessage).where(ChatMessage.channel_id == channel_id).order_by(ChatMessage.sent_at)
    return session.exec(query).all()


@router.post("/api/chat/channels/{channel_id}/messages", response_model=ChatMessage, status_code=201)
async def post_channel_message(
    channel_id: str,
    payload: MessageCreate,
    session: Session = Depends(get_session),
    current: Employee = Depends(get_current_employee),
):
    message = ChatMessage(
        id=str(uuid.uuid4()),
        channel_id=channel_id,
        sender_id=payload.sender_id,
        content=payload.content,
        sent_at=datetime.utcnow(),
    )
    session.add(message)
    session.commit()
    session.refresh(message)
    await manager.broadcast(channel_id, message.model_dump_json())
    return message


@router.websocket("/ws/chat/{channel_id}")
async def chat_websocket(websocket: WebSocket, channel_id: str, token: Optional[str] = Query(default=None)):
    # Browsers can't set custom headers on a WebSocket handshake, so the
    # auth token travels as a query param instead of an Authorization
    # header here. Reject the connection before accept() if it doesn't
    # resolve to a real session.
    employee_id = resolve_token(token)
    if not employee_id:
        await websocket.close(code=4401)
        return

    await manager.connect(channel_id, websocket)
    try:
        while True:
            raw = await websocket.receive_json()
            with Session(engine) as session:
                message = ChatMessage(
                    id=str(uuid.uuid4()),
                    channel_id=channel_id,
                    sender_id=raw.get("sender_id", employee_id),
                    content=raw.get("content", ""),
                    sent_at=datetime.utcnow(),
                )
                session.add(message)
                session.commit()
                session.refresh(message)
            await manager.broadcast(channel_id, message.model_dump_json())
    except WebSocketDisconnect:
        manager.disconnect(channel_id, websocket)
