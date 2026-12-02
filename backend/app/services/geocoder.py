import json
from typing import Any, Dict, List, Optional, Tuple
import urllib.parse
import urllib.request

from sqlmodel import Session, select

from ..config import get_settings
from ..models.location import GeocodeCache, Location
from ..models.property import Property


def _query_photon(query: str, limit: int = 5) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(f"{query}, Nigeria")
    # Bounding box covering Nigeria (lon_min, lat_min, lon_max, lat_max)
    url = f"https://photon.komoot.io/api/?q={encoded}&bbox=2.6,4.2,14.7,13.9&limit={limit}"
    req = urllib.request.Request(url, headers={"User-Agent": "UrbanovaRealEstate/2.0"})
    with urllib.request.urlopen(req, timeout=3) as resp:
        data = json.loads(resp.read().decode("utf-8", errors="ignore"))

    results: List[Dict[str, Any]] = []
    for feat in data.get("features", []):
        props = feat.get("properties", {})
        coords = (feat.get("geometry") or {}).get("coordinates") or []
        if len(coords) < 2:
            continue
        lng, lat = float(coords[0]), float(coords[1])
        country = (props.get("country") or "").lower()
        if country and "nigeria" not in country:
            continue
        name = props.get("name") or props.get("street") or props.get("district") or ""
        state = props.get("state") or ""
        city = props.get("city") or props.get("county") or ""
        if not name:
            continue
        label_parts = [p for p in [name, city if city != name else "", state] if p]
        results.append(
            {
                "label": ", ".join(label_parts),
                "name": name,
                "level": "place",
                "area": name,
                "city": city or None,
                "state": state or "Nigeria",
                "latitude": lat,
                "longitude": lng,
                "count": 0,
                "source": "photon",
            }
        )
    return results


def _query_google(query: str, api_key: str, limit: int = 5) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(query)
    url = (
        f"https://maps.googleapis.com/maps/api/geocode/json"
        f"?address={encoded}&components=country:NG&key={urllib.parse.quote(api_key)}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "UrbanovaRealEstate/2.0"})
    with urllib.request.urlopen(req, timeout=3) as resp:
        data = json.loads(resp.read().decode("utf-8", errors="ignore"))

    results: List[Dict[str, Any]] = []
    for item in data.get("results", [])[:limit]:
        loc = (item.get("geometry") or {}).get("location") or {}
        lat, lng = loc.get("lat"), loc.get("lng")
        if lat is None or lng is None:
            continue
        comps = item.get("address_components", [])
        state = ""
        city = ""
        area = ""
        for c in comps:
            types = set(c.get("types", []))
            if "administrative_area_level_1" in types:
                state = c.get("long_name", "")
            elif "locality" in types or "administrative_area_level_2" in types:
                city = city or c.get("long_name", "")
            elif "sublocality" in types or "neighborhood" in types or "route" in types:
                area = area or c.get("long_name", "")
        formatted = item.get("formatted_address", query)
        name = area or city or formatted.split(",")[0]
        results.append(
            {
                "label": formatted.replace(", Nigeria", ""),
                "name": name,
                "level": "place",
                "area": area or name,
                "city": city or None,
                "state": state or "Nigeria",
                "latitude": float(lat),
                "longitude": float(lng),
                "count": 0,
                "source": "google",
            }
        )
    return results


def _query_mapbox(query: str, token: str, limit: int = 5) -> List[Dict[str, Any]]:
    encoded = urllib.parse.quote(query)
    url = (
        f"https://api.mapbox.com/geocoding/v5/mapbox.places/{encoded}.json"
        f"?country=ng&limit={limit}&access_token={urllib.parse.quote(token)}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "UrbanovaRealEstate/2.0"})
    with urllib.request.urlopen(req, timeout=3) as resp:
        data = json.loads(resp.read().decode("utf-8", errors="ignore"))

    results: List[Dict[str, Any]] = []
    for feat in data.get("features", [])[:limit]:
        center = feat.get("center") or []
        if len(center) < 2:
            continue
        lng, lat = float(center[0]), float(center[1])
        name = feat.get("text") or ""
        place_name = (feat.get("place_name") or name).replace(", Nigeria", "")
        state = ""
        city = ""
        for ctx in feat.get("context", []):
            cid = ctx.get("id", "")
            if cid.startswith("region"):
                state = ctx.get("text", "")
            elif cid.startswith("place") or cid.startswith("locality"):
                city = ctx.get("text", "")
        results.append(
            {
                "label": place_name,
                "name": name,
                "level": "place",
                "area": name,
                "city": city or None,
                "state": state or "Nigeria",
                "latitude": lat,
                "longitude": lng,
                "count": 0,
                "source": "mapbox",
            }
        )
    return results


def _fetch_external_places(session: Session, query: str, limit: int = 5) -> List[Dict[str, Any]]:
    settings = get_settings()
    provider = (settings.geocode_provider or "photon").lower()
    if provider == "none":
        return []
    if provider == "google" and not settings.google_maps_api_key:
        provider = "photon"
    if provider == "mapbox" and not settings.mapbox_token:
        provider = "photon"

    cache_key = f"{provider}:{query.strip().lower()}"
    cached = session.get(GeocodeCache, cache_key)
    if cached:
        return list(cached.results_json or [])

    results: List[Dict[str, Any]] = []
    try:
        if provider == "google" and settings.google_maps_api_key:
            results = _query_google(query, settings.google_maps_api_key, limit=limit)
        elif provider == "mapbox" and settings.mapbox_token:
            results = _query_mapbox(query, settings.mapbox_token, limit=limit)
        else:
            results = _query_photon(query, limit=limit)
    except Exception:
        return []

    try:
        session.add(
            GeocodeCache(
                query_key=cache_key,
                provider=provider,
                results_json=results,
            )
        )
        session.commit()
    except Exception:
        session.rollback()
    return results


def search_places(
    session: Session,
    query: str,
    *,
    limit: int = 8,
    allow_external: bool = True,
) -> List[Dict[str, Any]]:
    """Searches all 36+FCT local Location records (with live listing counts) + cached geocoder fallback."""
    q = query.strip().lower()

    published = session.exec(
        select(Property).where(Property.status.in_(["published", "reserved"]))
    ).all()
    state_counts: Dict[str, int] = {}
    area_counts: Dict[Tuple[str, str], int] = {}
    for p in published:
        if p.state:
            state_counts[p.state.lower()] = state_counts.get(p.state.lower(), 0) + 1
        if p.state and p.area:
            key = (p.state.lower(), p.area.lower())
            area_counts[key] = area_counts.get(key, 0) + 1

    all_locs = session.exec(select(Location)).all()
    scored: List[Tuple[float, Dict[str, Any]]] = []

    for loc in all_locs:
        name_l = loc.name.lower()
        state_l = loc.state.lower()
        city_l = (loc.city or "").lower()
        aliases_l = [a.lower() for a in (loc.aliases or [])]

        if not q:
            cnt = (
                state_counts.get(state_l, 0)
                if loc.level == "state"
                else area_counts.get((state_l, name_l), 0)
            )
            if cnt == 0 and not loc.is_popular:
                continue
            score = cnt * 10 + (5 if loc.is_popular else 0) + (2 if loc.level == "state" else 1)
        else:
            matched = (
                q in name_l
                or q in state_l
                or (city_l and q in city_l)
                or any(q == al or q in al for al in aliases_l)
            )
            if not matched:
                continue
            cnt = (
                state_counts.get(state_l, 0)
                if loc.level == "state"
                else area_counts.get((state_l, name_l), 0)
            )
            exact_bonus = 50 if (name_l == q or q in aliases_l) else (25 if name_l.startswith(q) else 0)
            level_bonus = 8 if loc.level == "area" else (6 if loc.level == "state" else 2)
            score = exact_bonus + cnt * 10 + level_bonus + (4 if loc.is_popular else 0)

        label = loc.state if loc.level == "state" else f"{loc.name}, {loc.state}"
        scored.append(
            (
                score,
                {
                    "label": label,
                    "name": loc.name,
                    "level": loc.level,
                    "area": None if loc.level == "state" else loc.name,
                    "city": loc.city,
                    "state": loc.state,
                    "latitude": loc.latitude,
                    "longitude": loc.longitude,
                    "count": (
                        state_counts.get(state_l, 0)
                        if loc.level == "state"
                        else area_counts.get((state_l, name_l), 0)
                    ),
                    "source": "local",
                },
            )
        )

    scored.sort(key=lambda pair: (-pair[0], pair[1]["label"]))
    results: List[Dict[str, Any]] = []
    seen_labels: set[str] = set()
    for _, item in scored:
        key = item["label"].lower()
        if key not in seen_labels:
            seen_labels.add(key)
            results.append(item)
            if len(results) >= limit:
                break

    if allow_external and len(q) >= 3 and len(results) < 4:
        ext = _fetch_external_places(session, query.strip(), limit=5)
        for item in ext:
            key = item["label"].lower()
            if key not in seen_labels:
                seen_labels.add(key)
                results.append(item)
                if len(results) >= limit:
                    break

    return results[:limit]
