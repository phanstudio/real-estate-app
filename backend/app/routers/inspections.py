from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, or_, select

from ..database import get_session
from ..models.deal import Inspection
from ..models.property import Property
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.deal import InspectionCreate, InspectionRead, InspectionUpdate
from ..security import new_id
from ..services.hydrators import hydrate_inspections

router = APIRouter(prefix="/api/inspections", tags=["inspections"])


@router.post("", response_model=InspectionRead, status_code=201)
def book_inspection(
    payload: InspectionCreate,
    user: User = Depends(require_permission("inspections.book")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, payload.property_id)
    if not prop or prop.status not in {"published", "reserved"}:
        raise HTTPException(status_code=400, detail="Inspections can only be booked for published properties")

    host_id = prop.agent_id or prop.landlord_id or prop.created_by_id
    item = Inspection(
        id=new_id(),
        property_id=prop.id,
        customer_id=user.id,
        host_id=host_id,
        scheduled_at=payload.scheduled_at,
        mode=payload.mode,
        status="requested",
        notes=payload.notes.strip(),
    )
    session.add(item)
    session.commit()
    session.refresh(item)
    return hydrate_inspections(session, [item])[0]


@router.get("", response_model=List[InspectionRead])
def list_inspections(
    status: Optional[str] = None,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.role == "admin":
        stmt = select(Inspection)
    else:
        stmt = select(Inspection).where(
            or_(Inspection.customer_id == user.id, Inspection.host_id == user.id)
        )
    if status:
        stmt = stmt.where(Inspection.status == status)
    stmt = stmt.order_by(Inspection.scheduled_at.asc())
    return hydrate_inspections(session, session.exec(stmt).all())


@router.patch("/{inspection_id}", response_model=InspectionRead)
def update_inspection(
    inspection_id: str,
    payload: InspectionUpdate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    item = session.get(Inspection, inspection_id)
    if not item:
        raise HTTPException(status_code=404, detail="Inspection not found")
    if user.role != "admin" and user.id not in {item.customer_id, item.host_id}:
        raise HTTPException(status_code=403, detail="Not authorized to update this inspection")
    if payload.status in {"confirmed", "completed"} and user.id == item.customer_id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the host or admin can confirm or complete an inspection")

    item.status = payload.status
    if payload.notes is not None:
        item.notes = payload.notes.strip()
    session.add(item)
    session.commit()
    session.refresh(item)
    return hydrate_inspections(session, [item])[0]
