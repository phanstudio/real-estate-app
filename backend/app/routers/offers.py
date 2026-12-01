from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, or_, select

from ..database import get_session
from ..models.deal import Offer
from ..models.property import Property
from ..models.user import User
from ..rbac import get_current_user, require_permission
from ..schemas.deal import OfferCreate, OfferRead, OfferStatusUpdate
from ..security import new_id
from ..services.hydrators import hydrate_offers

router = APIRouter(prefix="/api/offers", tags=["offers"])


@router.post("", response_model=OfferRead, status_code=201)
def create_offer(
    payload: OfferCreate,
    user: User = Depends(require_permission("offers.create")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, payload.property_id)
    if not prop or prop.status not in {"published", "reserved"}:
        raise HTTPException(status_code=400, detail="Offers can only be placed on published listings")

    offer = Offer(
        id=new_id(),
        property_id=prop.id,
        customer_id=user.id,
        deal_type=payload.deal_type,
        offered_amount_ngn=max(payload.offered_amount_ngn, 0),
        message=payload.message.strip(),
        status="submitted",
    )
    session.add(offer)
    session.commit()
    session.refresh(offer)
    return hydrate_offers(session, [offer])[0]


@router.get("", response_model=List[OfferRead])
def list_offers(
    status: Optional[str] = None,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    if user.role == "admin":
        stmt = select(Offer)
    elif user.role == "customer":
        stmt = select(Offer).where(Offer.customer_id == user.id)
    else:
        prop_ids = session.exec(
            select(Property.id).where(
                or_(
                    Property.created_by_id == user.id,
                    Property.landlord_id == user.id,
                    Property.agent_id == user.id,
                )
            )
        ).all()
        if not prop_ids:
            return []
        stmt = select(Offer).where(Offer.property_id.in_(prop_ids))

    if status:
        stmt = stmt.where(Offer.status == status)
    stmt = stmt.order_by(Offer.updated_at.desc())
    return hydrate_offers(session, session.exec(stmt).all())


@router.patch("/{offer_id}/status", response_model=OfferRead)
def update_offer_status(
    offer_id: str,
    payload: OfferStatusUpdate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    offer = session.get(Offer, offer_id)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    prop = session.get(Property, offer.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Associated property not found")

    if payload.status == "cancelled":
        if user.id != offer.customer_id and user.role != "admin":
            raise HTTPException(status_code=403, detail="Only the customer or admin can cancel an offer")
        if offer.status == "completed":
            raise HTTPException(status_code=400, detail="Completed deals cannot be cancelled")
    else:
        is_owner = user.role == "admin" or user.id in {prop.created_by_id, prop.landlord_id, prop.agent_id}
        if not is_owner:
            raise HTTPException(status_code=403, detail="Only the assigned agent, landlord, or admin can update offer status")

    now = datetime.utcnow()
    offer.status = payload.status
    offer.updated_at = now
    if payload.payment_reference_note is not None:
        offer.payment_reference_note = payload.payment_reference_note.strip()
    if payload.proof_url is not None:
        offer.proof_url = payload.proof_url.strip() or None
    if payload.status == "payment_pending_verification":
        offer.marked_paid_by_id = user.id
        if prop.status == "published":
            prop.status = "reserved"
            prop.updated_at = now
            session.add(prop)
    elif payload.status == "accepted" and prop.status == "published":
        prop.status = "reserved"
        prop.updated_at = now
        session.add(prop)
    elif payload.status in {"declined", "cancelled"} and prop.status == "reserved":
        prop.status = "published"
        prop.updated_at = now
        session.add(prop)

    session.add(offer)
    session.commit()
    session.refresh(offer)
    return hydrate_offers(session, [offer])[0]
