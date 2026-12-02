from typing import Any, Dict, List, Optional, Tuple
from sqlmodel import Session, select

from ..models.location import Location
from ..models.property import Property
from ..security import new_id
from .nigeria_locations import AREA_COORDINATES, NIGERIA_LOCATIONS, POPULAR_AREAS

# All 36 Nigerian States + Abuja (FCT) with centroid coordinates, aliases, and key LGAs / towns
ALL_NIGERIA_STATES: List[Dict[str, Any]] = [
    {
        "state": "Abia",
        "lat": 5.5320,
        "lng": 7.4860,
        "aliases": ["Umuahia", "Aba"],
        "lgas": ["Aba North", "Aba South", "Umuahia North", "Umuahia South", "Ohafia", "Osisioma Ngwa", "Isiala Ngwa", "Arochukwu", "Bende", "Ukwa East", "Ukwa West", "Isuikwuato"],
    },
    {
        "state": "Adamawa",
        "lat": 9.3265,
        "lng": 12.3984,
        "aliases": ["Yola"],
        "lgas": ["Yola North", "Yola South", "Jimeta", "Mubi North", "Mubi South", "Numan", "Girei", "Ganye", "Michika", "Hong", "Gombi", "Mayo-Belwa"],
    },
    {
        "state": "Akwa Ibom",
        "lat": 5.0377,
        "lng": 7.9128,
        "aliases": ["Uyo", "Eket"],
        "lgas": ["Uyo", "Eket", "Ikot Ekpene", "Oron", "Ibeno", "Abak", "Etinan", "Itu", "Ikot Abasi", "Nsit Ubium", "Nsit Ibom", "Uruan"],
    },
    {
        "state": "Anambra",
        "lat": 6.2209,
        "lng": 7.0670,
        "aliases": ["Awka", "Onitsha", "Nnewi"],
        "lgas": ["Awka South", "Awka North", "Onitsha North", "Onitsha South", "Nnewi North", "Nnewi South", "Idemili North", "Idemili South", "Ihiala", "Aguata", "Oyi", "Ogbaru"],
    },
    {
        "state": "Bauchi",
        "lat": 10.3158,
        "lng": 9.8442,
        "aliases": ["Bauchi"],
        "lgas": ["Bauchi", "Azare", "Katagum", "Misau", "Ningil", "Tafawa Balewa", "Toro", "Dass", "Alkaleri", "Jama'are"],
    },
    {
        "state": "Bayelsa",
        "lat": 4.9267,
        "lng": 6.2676,
        "aliases": ["Yenagoa"],
        "lgas": ["Yenagoa", "Brass", "Nembe", "Ogbia", "Sagbama", "Southern Ijaw", "Kolokuma/Opokuma", "Ekeremor"],
    },
    {
        "state": "Benue",
        "lat": 7.7322,
        "lng": 8.5391,
        "aliases": ["Makurdi"],
        "lgas": ["Makurdi", "Gboko", "Otukpo", "Katsina-Ala", "Vandeikya", "Guma", "Gwer East", "Ukum", "Kwande", "Oju"],
    },
    {
        "state": "Borno",
        "lat": 11.8333,
        "lng": 13.1500,
        "aliases": ["Maiduguri"],
        "lgas": ["Maiduguri", "Jere", "Biu", "Konduga", "Bama", "Gwoza", "Monguno", "Ngala", "Dikwa", "Kukawa"],
    },
    {
        "state": "Cross River",
        "lat": 4.9757,
        "lng": 8.3417,
        "aliases": ["Calabar"],
        "lgas": ["Calabar Municipal", "Calabar South", "Odukpani", "Akpabuyo", "Akamkpa", "Ikom", "Ogoja", "Obudu", "Yakurr", "Biase"],
    },
    {
        "state": "Delta",
        "lat": 5.5160,
        "lng": 5.7500,
        "aliases": ["Asaba", "Warri"],
        "lgas": ["Oshimili South", "Oshimili North", "Asaba", "Warri South", "Uvwie", "Effurun", "Sapele", "Ughelli North", "Ughelli South", "Okpe", "Ethiope East", "Ika South"],
    },
    {
        "state": "Ebonyi",
        "lat": 6.3249,
        "lng": 8.1137,
        "aliases": ["Abakaliki"],
        "lgas": ["Abakaliki", "Ebonyi", "Afikpo North", "Afikpo South", "Ohaukwu", "Ishielu", "Ezza North", "Ikwo", "Onicha", "Ohaozara"],
    },
    {
        "state": "Edo",
        "lat": 6.3350,
        "lng": 5.6037,
        "aliases": ["Benin City", "Benin"],
        "lgas": ["Oredo", "Egor", "Ikpoba-Okha", "Ovia North-East", "Ovia South-West", "Uhunmwonde", "Esan West", "Ekpoma", "Etsako West", "Auchi"],
    },
    {
        "state": "Ekiti",
        "lat": 7.6211,
        "lng": 5.2215,
        "aliases": ["Ado-Ekiti", "Ado Ekiti"],
        "lgas": ["Ado-Ekiti", "Ikere", "Oye", "Ikole", "Ido-Osi", "Ijero", "Irepodun/Ifelodun", "Ekiti East", "Ekiti South-West"],
    },
    {
        "state": "Enugu",
        "lat": 6.4584,
        "lng": 7.5464,
        "aliases": ["Enugu", "042"],
        "lgas": ["Enugu North", "Enugu South", "Enugu East", "Nsukka", "Udi", "Oji River", "Awgu", "Nkanu West", "Nkanu East", "Ezeagu"],
    },
    {
        "state": "Abuja (FCT)",
        "lat": 9.0765,
        "lng": 7.3986,
        "aliases": ["Abuja", "FCT", "FCT Abuja"],
        "lgas": ["Abuja Municipal", "AMAC", "Bwari", "Gwagwalada", "Kuje", "Kwali", "Abaji", "Kubwa", "Lugbe", "Lokogoma", "Garki", "Wuse", "Jahi", "Utako", "Gwarinpa"],
    },
    {
        "state": "Gombe",
        "lat": 10.2897,
        "lng": 11.1711,
        "aliases": ["Gombe"],
        "lgas": ["Gombe", "Akko", "Billiri", "Kaltungo", "Dukku", "Funakaye", "Yamaltu/Deba", "Balanga"],
    },
    {
        "state": "Imo",
        "lat": 5.4836,
        "lng": 7.0333,
        "aliases": ["Owerri"],
        "lgas": ["Owerri Municipal", "Owerri North", "Owerri West", "Orlu", "Okigwe", "Mbaitoli", "Ikeduru", "Ngor Okpala", "Ohaji/Egbema", "Oguta"],
    },
    {
        "state": "Jigawa",
        "lat": 11.7562,
        "lng": 9.3389,
        "aliases": ["Dutse"],
        "lgas": ["Dutse", "Hadejia", "Gumel", "Kazaure", "Birnin Kudu", "Jahun", "Ringim", "Babura"],
    },
    {
        "state": "Kaduna",
        "lat": 10.5105,
        "lng": 7.4165,
        "aliases": ["Kaduna", "Zaria"],
        "lgas": ["Kaduna North", "Kaduna South", "Chikun", "Igabi", "Zaria", "Sabon Gari", "Kafanchan", "Jema'a", "Zangon Kataf", "Barnawa", "Malali"],
    },
    {
        "state": "Kano",
        "lat": 12.0022,
        "lng": 8.5920,
        "aliases": ["Kano"],
        "lgas": ["Kano Municipal", "Nassarawa", "Fagge", "Dala", "Gwale", "Tarauni", "Ungogo", "Kumbotso", "Bichi", "Rano", "Wudil"],
    },
    {
        "state": "Katsina",
        "lat": 12.9908,
        "lng": 7.6018,
        "aliases": ["Katsina"],
        "lgas": ["Katsina", "Daura", "Funtua", "Malumfashi", "Dutsin-Ma", "Kankia", "Jibia", "Mani"],
    },
    {
        "state": "Kebbi",
        "lat": 12.4539,
        "lng": 4.1975,
        "aliases": ["Birnin Kebbi"],
        "lgas": ["Birnin Kebbi", "Argungu", "Yauri", "Zuru", "Jega", "Bagudo", "Bunza"],
    },
    {
        "state": "Kogi",
        "lat": 7.7969,
        "lng": 6.7405,
        "aliases": ["Lokoja"],
        "lgas": ["Lokoja", "Okene", "Kabba/Bunu", "Idah", "Ankpa", "Dekina", "Ajaokuta", "Adavi"],
    },
    {
        "state": "Kwara",
        "lat": 8.4966,
        "lng": 4.5421,
        "aliases": ["Ilorin"],
        "lgas": ["Ilorin West", "Ilorin East", "Ilorin South", "Offa", "Asa", "Moro", "Edu", "Ifelodun", "Irepodun", "GRA Ilorin", "Tanke"],
    },
    {
        "state": "Lagos",
        "lat": 6.5244,
        "lng": 3.3792,
        "aliases": ["Eko", "Lagos Island", "Lagos Mainland", "Lekki", "VI"],
        "lgas": ["Eti-Osa", "Ikeja", "Lagos Island", "Lagos Mainland", "Surulere", "Kosofe", "Alimosho", "Amuwo-Odofin", "Apapa", "Badagry", "Epe", "Ibeju-Lekki", "Ikorodu", "Mushin", "Ojo", "Oshodi-Isolo", "Shomolu", "Agege", "Ifako-Ijaiye", "Ajeromi-Ifelodun"],
    },
    {
        "state": "Nasarawa",
        "lat": 8.4912,
        "lng": 8.5150,
        "aliases": ["Lafia", "Karu", "Mararaba"],
        "lgas": ["Lafia", "Karu", "Keffi", "Nasarawa", "Akwanga", "Doma", "Mararaba", "Masaka"],
    },
    {
        "state": "Niger",
        "lat": 9.6152,
        "lng": 6.5478,
        "aliases": ["Minna", "Suleja"],
        "lgas": ["Chanchaga", "Minna", "Bosso", "Suleja", "Bida", "Kontagora", "Mokwa", "Lapai"],
    },
    {
        "state": "Ogun",
        "lat": 7.1475,
        "lng": 3.3619,
        "aliases": ["Abeokuta", "Ota", "Sagamu"],
        "lgas": ["Abeokuta South", "Abeokuta North", "Ado-Odo/Ota", "Sagamu", "Ijebu Ode", "Obafemi Owode", "Ifo", "Yewa South", "Odeda", "Arepo", "Magboro"],
    },
    {
        "state": "Ondo",
        "lat": 7.2571,
        "lng": 5.2058,
        "aliases": ["Akure", "Ondo"],
        "lgas": ["Akure South", "Akure North", "Ondo West", "Owo", "Okitipupa", "Akoko North-East", "Ilaje", "Alagbaka"],
    },
    {
        "state": "Osun",
        "lat": 7.7827,
        "lng": 4.5418,
        "aliases": ["Osogbo", "Ile-Ife"],
        "lgas": ["Osogbo", "Olorunda", "Ife Central", "Ife East", "Ilesa East", "Ilesa West", "Ede North", "Ede South", "Iwo", "Ikirun"],
    },
    {
        "state": "Oyo",
        "lat": 7.3775,
        "lng": 3.9470,
        "aliases": ["Ibadan", "Ogbomoso"],
        "lgas": ["Ibadan North", "Ibadan North-East", "Ibadan North-West", "Ibadan South-East", "Ibadan South-West", "Akinyele", "Egbeda", "Ido", "Lagelu", "Oluyole", "Ona Ara", "Ogbomosho North", "Oyo East"],
    },
    {
        "state": "Plateau",
        "lat": 9.8965,
        "lng": 8.8583,
        "aliases": ["Jos"],
        "lgas": ["Jos North", "Jos South", "Jos East", "Barkin Ladi", "Pankshin", "Shendam", "Mangu", "Rayfield"],
    },
    {
        "state": "Rivers",
        "lat": 4.8156,
        "lng": 7.0498,
        "aliases": ["Port Harcourt", "PH", "PHC"],
        "lgas": ["Port Harcourt", "Obio/Akpor", "Eleme", "Ikwerre", "Oyigbo", "Okrika", "Bonny", "Degema", "Ahoada East", "Etche", "GRA Phase 2"],
    },
    {
        "state": "Sokoto",
        "lat": 13.0059,
        "lng": 5.2476,
        "aliases": ["Sokoto"],
        "lgas": ["Sokoto North", "Sokoto South", "Wamakko", "Bodinga", "Tambuwal", "Gwadabawa", "Illela"],
    },
    {
        "state": "Taraba",
        "lat": 8.8937,
        "lng": 11.3596,
        "aliases": ["Jalingo"],
        "lgas": ["Jalingo", "Wukari", "Takum", "Bali", "Sardauna", "Gembu", "Zing"],
    },
    {
        "state": "Yobe",
        "lat": 11.7469,
        "lng": 11.9608,
        "aliases": ["Damaturu", "Potiskum"],
        "lgas": ["Damaturu", "Potiskum", "Nguru", "Gashua", "Geidam", "Fika"],
    },
    {
        "state": "Zamfara",
        "lat": 12.1628,
        "lng": 6.6614,
        "aliases": ["Gusau"],
        "lgas": ["Gusau", "Kaura Namoda", "Talata Mafara", "Anka", "Bungudu", "Zurmi"],
    },
]

AREA_ALIASES: Dict[str, List[str]] = {
    "Victoria Island": ["VI", "V.I.", "V.I"],
    "Lekki Phase 1": ["Lekki 1", "Lekki Ph 1", "Admiralty"],
    "Banana Island": ["Banana"],
    "Wuse II": ["Wuse 2"],
    "Ikeja GRA": ["GRA Ikeja"],
    "Old GRA": ["Old GRA PH", "GRA Port Harcourt"],
    "New GRA": ["New GRA PH"],
    "VGC": ["Victoria Garden City"],
}


def seed_locations_if_needed(session: Session) -> int:
    """Seeds all 36 States + Abuja FCT, LGAs, and curated districts if not yet populated."""
    existing_states = session.exec(
        select(Location).where(Location.level == "state")
    ).all()
    if len(existing_states) >= len(ALL_NIGERIA_STATES):
        return 0

    existing_keys = {
        (row.level, row.state.lower(), row.name.lower())
        for row in session.exec(select(Location)).all()
    }
    popular_set = {p["area"] for p in POPULAR_AREAS}
    state_coords: Dict[str, Tuple[float, float]] = {}
    added = 0

    for st_entry in ALL_NIGERIA_STATES:
        st_name = st_entry["state"]
        st_lat = float(st_entry["lat"])
        st_lng = float(st_entry["lng"])
        state_coords[st_name] = (st_lat, st_lng)

        if ("state", st_name.lower(), st_name.lower()) not in existing_keys:
            session.add(
                Location(
                    id=new_id(),
                    name=st_name,
                    level="state",
                    state=st_name,
                    city=None,
                    latitude=st_lat,
                    longitude=st_lng,
                    aliases=st_entry.get("aliases", []),
                    is_popular=st_name in {"Lagos", "Abuja (FCT)", "Rivers", "Oyo"},
                    source="seed",
                )
            )
            existing_keys.add(("state", st_name.lower(), st_name.lower()))
            added += 1

        for lga in st_entry.get("lgas", []):
            key = ("lga", st_name.lower(), lga.lower())
            if key not in existing_keys:
                session.add(
                    Location(
                        id=new_id(),
                        name=lga,
                        level="lga",
                        state=st_name,
                        city=lga,
                        latitude=st_lat,
                        longitude=st_lng,
                        aliases=[],
                        is_popular=False,
                        source="seed",
                    )
                )
                existing_keys.add(key)
                added += 1

    # Seed curated real-estate districts with exact coordinates & aliases
    for st_block in NIGERIA_LOCATIONS:
        st_name = st_block["state"]
        fallback_lat, fallback_lng = state_coords.get(st_name, (9.0765, 7.3986))
        for ct_block in st_block["cities"]:
            ct_name = ct_block["city"]
            for area_name in ct_block["areas"]:
                key = ("area", st_name.lower(), area_name.lower())
                coords = AREA_COORDINATES.get(area_name, (fallback_lat, fallback_lng))
                if key not in existing_keys:
                    session.add(
                        Location(
                            id=new_id(),
                            name=area_name,
                            level="area",
                            state=st_name,
                            city=ct_name,
                            latitude=coords[0],
                            longitude=coords[1],
                            aliases=AREA_ALIASES.get(area_name, []),
                            is_popular=area_name in popular_set,
                            source="seed",
                        )
                    )
                    existing_keys.add(key)
                    added += 1

    if added:
        session.commit()
    return added


def resolve_coordinates_for_place(
    session: Session, state: Optional[str], area: Optional[str]
) -> Optional[Tuple[float, float]]:
    if area:
        if area in AREA_COORDINATES:
            return AREA_COORDINATES[area]
        row = session.exec(
            select(Location).where(Location.name.ilike(area.strip()))
        ).first()
        if row and row.latitude is not None and row.longitude is not None:
            return (row.latitude, row.longitude)
    if state:
        row = session.exec(
            select(Location).where(
                Location.level == "state",
                Location.state.ilike(state.strip()),
            )
        ).first()
        if row and row.latitude is not None and row.longitude is not None:
            return (row.latitude, row.longitude)
        for st_entry in ALL_NIGERIA_STATES:
            if st_entry["state"].lower() == state.strip().lower():
                return (float(st_entry["lat"]), float(st_entry["lng"]))
    return None


def upsert_location_from_property(session: Session, prop: Property) -> None:
    """Auto-registers newly published areas/estates in Location so all locations stay searchable."""
    if not prop.state:
        return
    st_name = prop.state.strip()
    area_name = (prop.area or "").strip()

    state_row = session.exec(
        select(Location).where(Location.level == "state", Location.state.ilike(st_name))
    ).first()
    if not state_row:
        coords = resolve_coordinates_for_place(session, st_name, None)
        state_row = Location(
            id=new_id(),
            name=st_name,
            level="state",
            state=st_name,
            latitude=coords[0] if coords else prop.latitude,
            longitude=coords[1] if coords else prop.longitude,
            source="listing_publish",
        )
        session.add(state_row)

    if area_name:
        area_row = session.exec(
            select(Location).where(
                Location.state.ilike(st_name),
                Location.name.ilike(area_name),
            )
        ).first()
        if not area_row:
            lat = prop.latitude
            lng = prop.longitude
            if lat is None or lng is None:
                fallback = resolve_coordinates_for_place(session, st_name, area_name)
                if fallback:
                    lat, lng = fallback
            session.add(
                Location(
                    id=new_id(),
                    name=area_name,
                    level="area",
                    state=st_name,
                    city=prop.city or None,
                    latitude=lat,
                    longitude=lng,
                    source="listing_publish",
                )
            )
