from datetime import datetime
import re
from typing import Optional

from fastapi import HTTPException
from sqlmodel import Session

from ..models.property import Property, PropertyReviewLog
from ..models.user import User
from ..schemas.property import PropertyCreate, PropertyReviewRequest, PropertyUpdate
from ..security import new_id
from .nigeria_dataset import resolve_coordinates_for_place, upsert_location_from_property


def _slugify(text: str) -> str:
    clean = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    suffix = new_id()[-6:].lower()
    return f"{clean[:48]}-{suffix}" if clean else f"property-{suffix}"


def _log_review(
    session: Session,
    property_id: str,
    actor_id: str,
    from_status: str,
    to_status: str,
    notes: str = "",
) -> None:
    session.add(
        PropertyReviewLog(
            id=new_id(),
            property_id=property_id,
            actor_id=actor_id,
            from_status=from_status,
            to_status=to_status,
            notes=notes,
        )
    )


def user_owns_or_linked(user: User, prop: Property) -> bool:
    return (
        user.role == "admin"
        or prop.created_by_id == user.id
        or prop.landlord_id == user.id
        or prop.agent_id == user.id
    )


def _validate_partner(session: Session, user_id: Optional[str], expected_role: str) -> Optional[str]:
    if not user_id:
        return None
    partner = session.get(User, user_id)
    if not partner or partner.role != expected_role:
        raise HTTPException(status_code=400, detail=f"Selected partner is not a valid {expected_role}")
    return partner.id


def create_property_draft(session: Session, creator: User, payload: PropertyCreate) -> Property:
    landlord_id = payload.landlord_id or (creator.id if creator.role == "landlord" else None)
    agent_id = payload.agent_id or (creator.id if creator.role == "agent" else None)

    if landlord_id:
        _validate_partner(session, landlord_id, "landlord")
    if agent_id:
        _validate_partner(session, agent_id, "agent")

    initial_status = "pending_review" if payload.submit_for_review else "draft"
    now = datetime.utcnow()
    coords = resolve_coordinates_for_place(session, payload.state, payload.area)
    prop = Property(
        id=new_id(),
        slug=_slugify(f"{payload.title}-{payload.area or payload.city}"),
        title=payload.title.strip(),
        summary=payload.summary.strip(),
        description=payload.description.strip(),
        listing_type=payload.listing_type,
        property_type=payload.property_type,
        price_ngn=max(payload.price_ngn, 0),
        rent_period=payload.rent_period,
        agency_fee_ngn=max(payload.agency_fee_ngn, 0),
        legal_fee_ngn=max(payload.legal_fee_ngn, 0),
        caution_fee_ngn=max(payload.caution_fee_ngn, 0),
        service_charge_ngn=max(payload.service_charge_ngn, 0),
        state=payload.state,
        city=payload.city,
        area=payload.area,
        address=payload.address,
        latitude=coords[0] if coords else None,
        longitude=coords[1] if coords else None,
        bedrooms=max(payload.bedrooms, 0),
        bathrooms=max(payload.bathrooms, 0),
        toilets=max(payload.toilets, 0),
        parking_spaces=max(payload.parking_spaces, 0),
        floors=max(payload.floors, 1),
        area_sqm=max(payload.area_sqm, 0),
        furnishing=payload.furnishing,
        amenities=payload.amenities,
        images=payload.images,
        title_document_type=payload.title_document_type,
        title_document_url=payload.title_document_url,
        title_verified=False,
        created_by_id=creator.id,
        landlord_id=landlord_id,
        agent_id=agent_id,
        status=initial_status,
        submitted_at=now if payload.submit_for_review else None,
        created_at=now,
        updated_at=now,
    )
    session.add(prop)
    _log_review(
        session,
        prop.id,
        creator.id,
        "new",
        initial_status,
        "Submitted directly for admin review" if payload.submit_for_review else "Created as draft",
    )
    session.commit()
    session.refresh(prop)
    return prop


def update_property_listing(
    session: Session,
    actor: User,
    prop: Property,
    payload: PropertyUpdate,
) -> Property:
    if not user_owns_or_linked(actor, prop):
        raise HTTPException(status_code=403, detail="You cannot edit this property")
    if prop.status in {"sold", "rented"} and actor.role != "admin":
        raise HTTPException(status_code=400, detail="Closed properties cannot be edited by uploaders")

    data = payload.model_dump(exclude_unset=True)
    if "landlord_id" in data and data["landlord_id"]:
        _validate_partner(session, data["landlord_id"], "landlord")
    if "agent_id" in data and data["agent_id"]:
        _validate_partner(session, data["agent_id"], "agent")
    if "is_featured" in data and actor.role != "admin":
        data.pop("is_featured")

    for field, value in data.items():
        setattr(prop, field, value)

    now = datetime.utcnow()
    prop.updated_at = now

    # Re-approval safeguard: any non-admin edit to a live listing moves it back to pending_review.
    if actor.role != "admin" and prop.status == "published":
        prop.status = "pending_review"
        prop.submitted_at = now
        prop.review_notes = "Edited after publishing — awaiting admin re-approval."
        _log_review(
            session,
            prop.id,
            actor.id,
            "published",
            "pending_review",
            "Live listing modified by uploader; moved back to pending_review for re-approval.",
        )

    session.add(prop)
    session.commit()
    session.refresh(prop)
    return prop


def submit_property_for_review(session: Session, actor: User, prop: Property) -> Property:
    if not user_owns_or_linked(actor, prop):
        raise HTTPException(status_code=403, detail="You cannot submit this property")
    if prop.status not in {"draft", "changes_requested", "rejected"}:
        raise HTTPException(
            status_code=400,
            detail=f"Property in '{prop.status}' status cannot be submitted for review",
        )
    prev = prop.status
    now = datetime.utcnow()
    prop.status = "pending_review"
    prop.submitted_at = now
    prop.updated_at = now
    _log_review(session, prop.id, actor.id, prev, "pending_review", "Submitted for admin review")
    session.add(prop)
    session.commit()
    session.refresh(prop)
    return prop


def review_property(
    session: Session,
    admin: User,
    prop: Property,
    payload: PropertyReviewRequest,
) -> Property:
    if payload.decision in {"request_changes", "reject"} and not payload.notes.strip():
        raise HTTPException(status_code=400, detail="Please include review notes for the uploader")

    prev = prop.status
    now = datetime.utcnow()
    decision_map = {
        "approve": "published",
        "request_changes": "changes_requested",
        "reject": "rejected",
    }
    next_status = decision_map[payload.decision]
    prop.status = next_status
    prop.reviewed_by_id = admin.id
    prop.reviewed_at = now
    prop.review_notes = payload.notes.strip() or None
    prop.updated_at = now

    if payload.title_verified is not None:
        prop.title_verified = payload.title_verified
    elif payload.decision == "approve" and not prop.title_verified:
        prop.title_verified = True

    if next_status == "published" and not prop.published_at:
        prop.published_at = now
    if next_status == "published":
        if prop.latitude is None or prop.longitude is None:
            coords = resolve_coordinates_for_place(session, prop.state, prop.area)
            if coords:
                prop.latitude, prop.longitude = coords
        upsert_location_from_property(session, prop)

    _log_review(
        session,
        prop.id,
        admin.id,
        prev,
        next_status,
        payload.notes.strip() or f"Admin decision: {payload.decision}",
    )
    session.add(prop)
    session.commit()
    session.refresh(prop)
    return prop
