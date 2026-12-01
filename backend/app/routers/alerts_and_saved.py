from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from ..database import get_session
from ..models.customer_features import SavedProperty, SearchAlert
from ..models.property import Property
from ..models.user import User
from ..rbac import get_current_user
from ..schemas.property import SavedPropertyRead, SearchAlertCreate, SearchAlertRead
from ..security import new_id
from ..services.hydrators import hydrate_properties
from ..services.notifications import notify_user

router = APIRouter(prefix="/api", tags=["customer-features"])


@router.get("/saved-properties", response_model=List[SavedPropertyRead])
def list_saved_properties(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    saved_rows = session.exec(
        select(SavedProperty)
        .where(SavedProperty.user_id == user.id)
        .order_by(SavedProperty.created_at.desc())
    ).all()
    if not saved_rows:
        return []
    prop_ids = [r.property_id for r in saved_rows]
    props = session.exec(select(Property).where(Property.id.in_(prop_ids))).all()
    hydrated = {p.id: p for p in hydrate_properties(session, props, current_user_id=user.id)}
    result: List[SavedPropertyRead] = []
    for row in saved_rows:
        if row.property_id in hydrated:
            result.append(
                SavedPropertyRead(
                    id=row.id,
                    property_id=row.property_id,
                    created_at=row.created_at,
                    property=hydrated[row.property_id],
                )
            )
    return result


@router.post("/saved-properties/{property_id}", response_model=SavedPropertyRead, status_code=201)
def save_property(
    property_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prop = session.get(Property, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    existing = session.exec(
        select(SavedProperty).where(
            SavedProperty.user_id == user.id,
            SavedProperty.property_id == property_id,
        )
    ).first()
    if not existing:
        existing = SavedProperty(id=new_id(), user_id=user.id, property_id=property_id)
        session.add(existing)
        session.commit()
        session.refresh(existing)
    hydrated = hydrate_properties(session, [prop], current_user_id=user.id)[0]
    return SavedPropertyRead(
        id=existing.id,
        property_id=existing.property_id,
        created_at=existing.created_at,
        property=hydrated,
    )


@router.delete("/saved-properties/{property_id}", status_code=204)
def unsave_property(
    property_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    existing = session.exec(
        select(SavedProperty).where(
            SavedProperty.user_id == user.id,
            SavedProperty.property_id == property_id,
        )
    ).first()
    if existing:
        session.delete(existing)
        session.commit()
    return None


def _to_alert_read(alert: SearchAlert) -> SearchAlertRead:
    return SearchAlertRead(
        id=alert.id,
        user_id=alert.user_id,
        label=alert.label,
        filters=alert.filters_json or {},
        is_active=alert.is_active,
        last_matched_at=alert.last_matched_at,
        created_at=alert.created_at,
    )


@router.get("/alerts", response_model=List[SearchAlertRead])
def list_search_alerts(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    rows = session.exec(
        select(SearchAlert)
        .where(SearchAlert.user_id == user.id)
        .order_by(SearchAlert.created_at.desc())
    ).all()
    return [_to_alert_read(a) for a in rows]


@router.post("/alerts", response_model=SearchAlertRead, status_code=201)
def create_search_alert(
    payload: SearchAlertCreate,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    clean_filters = {
        k: v for k, v in (payload.filters or {}).items() if v is not None and v != ""
    }
    label = payload.label.strip()
    if not label:
        parts = []
        if clean_filters.get("listing_type"):
            parts.append(str(clean_filters["listing_type"]).replace("_", " ").title())
        if clean_filters.get("property_type"):
            parts.append(str(clean_filters["property_type"]).replace("_", " ").title())
        if clean_filters.get("area"):
            parts.append(f"in {clean_filters['area']}")
        elif clean_filters.get("city"):
            parts.append(f"in {clean_filters['city']}")
        elif clean_filters.get("state"):
            parts.append(f"in {clean_filters['state']}")
        if clean_filters.get("max_price"):
            parts.append(f"up to ₦{int(clean_filters['max_price']):,}")
        label = " ".join(parts) or "Saved property search"

    alert = SearchAlert(
        id=new_id(),
        user_id=user.id,
        label=label,
        filters_json=clean_filters,
        is_active=True,
    )
    session.add(alert)
    notify_user(
        session,
        user=user,
        category="search_alert",
        title="Search alert confirmed",
        body=f"We're watching \"{label}\" and will notify you the moment a matching listing appears.",
        target_route="/account",
        send_push=True,
        send_email=True,
        metadata={"alert_id": alert.id},
    )
    session.commit()
    session.refresh(alert)
    return _to_alert_read(alert)


@router.delete("/alerts/{alert_id}", status_code=204)
def delete_search_alert(
    alert_id: str,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    alert = session.get(SearchAlert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Search alert not found")
    if alert.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized to delete this alert")
    session.delete(alert)
    session.commit()
    return None
