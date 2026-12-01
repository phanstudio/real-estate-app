from fastapi import APIRouter, Query

from ..services.nigeria_locations import (
    find_nearest_area,
    get_catalog_payload,
    suggest_closest_areas,
)

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("/locations")
def get_locations_and_catalog():
    return get_catalog_payload()


@router.get("/area-suggest")
def suggest_areas(q: str = Query(default=""), limit: int = Query(default=5, ge=1, le=10)):
    return {"query": q, "suggestions": suggest_closest_areas(q, limit=limit)}


@router.get("/nearest-area")
def nearest_area(lat: float = Query(...), lng: float = Query(...)):
    match = find_nearest_area(lat, lng)
    return {"match": match}
