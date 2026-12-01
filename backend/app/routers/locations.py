from fastapi import APIRouter

from ..services.nigeria_locations import get_catalog_payload

router = APIRouter(prefix="/api/catalog", tags=["catalog"])


@router.get("/locations")
def get_locations_and_catalog():
    return get_catalog_payload()
