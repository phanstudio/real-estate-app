from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select

from ..database import get_session
from ..models.property import Property
from ..services.nigeria_locations import (
    build_live_catalog_payload,
    find_nearest_area,
    suggest_closest_areas,
)

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("/locations")
def get_locations_and_catalog(session: Session = Depends(get_session)):
    published = session.exec(
        select(Property).where(Property.status.in_(["published", "reserved"]))
    ).all()
    return build_live_catalog_payload(published)


@router.get("/area-suggest")
def suggest_areas(q: str = Query(default=""), limit: int = Query(default=5, ge=1, le=10)):
    return {"query": q, "suggestions": suggest_closest_areas(q, limit=limit)}


@router.get("/nearest-area")
def nearest_area(lat: float = Query(...), lng: float = Query(...)):
    match = find_nearest_area(lat, lng)
    return {"match": match}
