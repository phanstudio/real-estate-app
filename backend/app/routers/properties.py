from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, or_, select

from ..database import get_session
from ..models.property import Property
from ..models.user import User
from ..rbac import require_permission
from ..schemas.property import (
    PropertyCreate,
    PropertyDetailRead,
    PropertyRead,
    PropertyReviewRequest,
    PropertyUpdate,
)
from ..services.hydrators import hydrate_properties, hydrate_property_detail
from ..services.property_pipeline import (
    create_property_draft,
    review_property,
    submit_property_for_review,
    update_property_listing,
    user_owns_or_linked,
)

router = APIRouter(prefix="/api/properties", tags=["properties"])


@router.get("", response_model=List[PropertyRead])
def list_public_properties(
    listing_type: Optional[str] = None,
    property_type: Optional[str] = None,
    state: Optional[str] = None,
    city: Optional[str] = None,
    area: Optional[str] = None,
    min_price: Optional[int] = Query(default=None, ge=0),
    max_price: Optional[int] = Query(default=None, ge=0),
    bedrooms: Optional[int] = Query(default=None, ge=0),
    furnishing: Optional[str] = None,
    title_verified: Optional[bool] = None,
    featured_only: bool = False,
    q: Optional[str] = None,
    sort: str = "newest",
    session: Session = Depends(get_session),
):
    """Public marketplace endpoint returning ONLY published or reserved properties."""
    stmt = select(Property).where(Property.status.in_(["published", "reserved"]))

    if listing_type:
        stmt = stmt.where(Property.listing_type == listing_type)
    if property_type:
        stmt = stmt.where(Property.property_type == property_type)
    if state:
        stmt = stmt.where(Property.state == state)
    if city:
        stmt = stmt.where(Property.city == city)
    if area:
        stmt = stmt.where(Property.area == area)
    if min_price is not None:
        stmt = stmt.where(Property.price_ngn >= min_price)
    if max_price is not None:
        stmt = stmt.where(Property.price_ngn <= max_price)
    if bedrooms is not None and bedrooms > 0:
        stmt = stmt.where(Property.bedrooms >= bedrooms)
    if furnishing:
        stmt = stmt.where(Property.furnishing == furnishing)
    if title_verified is True:
        stmt = stmt.where(Property.title_verified == True)  # noqa: E712
    if featured_only:
        stmt = stmt.where(Property.is_featured == True)  # noqa: E712
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Property.title.ilike(pattern),
                Property.area.ilike(pattern),
                Property.city.ilike(pattern),
                Property.state.ilike(pattern),
                Property.summary.ilike(pattern),
            )
        )

    if sort == "price_asc":
        stmt = stmt.order_by(Property.price_ngn.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Property.price_ngn.desc())
    elif sort == "popular":
        stmt = stmt.order_by(Property.views_count.desc())
    else:
        stmt = stmt.order_by(Property.published_at.desc(), Property.created_at.desc())

    props = session.exec(stmt).all()
    return hydrate_properties(session, props)


@router.get("/mine", response_model=List[PropertyRead])
def list_my_properties(
    status: Optional[str] = None,
    user: User = Depends(require_permission("dashboard.uploader")),
    session: Session = Depends(get_session),
):
    stmt = select(Property).where(
        or_(
            Property.created_by_id == user.id,
            Property.landlord_id == user.id,
            Property.agent_id == user.id,
        )
    )
    if status:
        stmt = stmt.where(Property.status == status)
    stmt = stmt.order_by(Property.updated_at.desc())
    return hydrate_properties(session, session.exec(stmt).all())


@router.get("/admin/all", response_model=List[PropertyRead])
def list_all_properties_admin(
    status: Optional[str] = None,
    listing_type: Optional[str] = None,
    q: Optional[str] = None,
    _: User = Depends(require_permission("properties.manage_all")),
    session: Session = Depends(get_session),
):
    stmt = select(Property)
    if status:
        stmt = stmt.where(Property.status == status)
    if listing_type:
        stmt = stmt.where(Property.listing_type == listing_type)
    if q:
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(Property.title.ilike(pattern), Property.area.ilike(pattern), Property.city.ilike(pattern))
        )
    stmt = stmt.order_by(Property.updated_at.desc())
    return hydrate_properties(session, session.exec(stmt).all())


@router.get("/admin/review-queue", response_model=List[PropertyDetailRead])
def list_review_queue(
    status: str = "pending_review",
    _: User = Depends(require_permission("properties.review")),
    session: Session = Depends(get_session),
):
    stmt = select(Property).where(Property.status == status).order_by(Property.submitted_at.asc())
    props = session.exec(stmt).all()
    return [hydrate_property_detail(session, p) for p in props]


@router.get("/{id_or_slug}", response_model=PropertyDetailRead)
def get_property_detail(
    id_or_slug: str,
    increment_view: bool = False,
    session: Session = Depends(get_session),
):
    prop = session.exec(
        select(Property).where(or_(Property.id == id_or_slug, Property.slug == id_or_slug))
    ).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if increment_view and prop.status in {"published", "reserved"}:
        prop.views_count += 1
        session.add(prop)
        session.commit()
        session.refresh(prop)
    return hydrate_property_detail(session, prop)


@router.post("", response_model=PropertyDetailRead, status_code=201)
def create_property(
    payload: PropertyCreate,
    user: User = Depends(require_permission("properties.create_draft")),
    session: Session = Depends(get_session),
):
    prop = create_property_draft(session, user, payload)
    return hydrate_property_detail(session, prop)


@router.patch("/{property_id}", response_model=PropertyDetailRead)
def patch_property(
    property_id: str,
    payload: PropertyUpdate,
    user: User = Depends(require_permission("properties.edit_own")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    updated = update_property_listing(session, user, prop, payload)
    return hydrate_property_detail(session, updated)


@router.post("/{property_id}/submit", response_model=PropertyDetailRead)
def submit_property(
    property_id: str,
    user: User = Depends(require_permission("properties.submit_review")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    updated = submit_property_for_review(session, user, prop)
    return hydrate_property_detail(session, updated)


@router.post("/{property_id}/review", response_model=PropertyDetailRead)
def admin_review_property(
    property_id: str,
    payload: PropertyReviewRequest,
    admin: User = Depends(require_permission("properties.review", "properties.publish")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    updated = review_property(session, admin, prop, payload)
    return hydrate_property_detail(session, updated)


@router.delete("/{property_id}", status_code=204)
def delete_property_draft(
    property_id: str,
    user: User = Depends(require_permission("properties.delete_own_draft")),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    if not user_owns_or_linked(user, prop):
        raise HTTPException(status_code=403, detail="Not authorized to delete this listing")
    if user.role != "admin" and prop.status not in {"draft", "rejected", "changes_requested"}:
        raise HTTPException(status_code=400, detail="Only unpublished drafts can be deleted")
    session.delete(prop)
    session.commit()
    return None
