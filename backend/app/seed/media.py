from typing import Dict, List


def _unsplash_photo(photo_id: str, section: str, caption: str = "") -> dict:
    return {
        "url": f"https://images.unsplash.com/{photo_id}?auto=format&fm=webp&fit=crop&w=1600&q=82",
        "thumbnail_url": f"https://images.unsplash.com/{photo_id}?auto=format&fm=webp&fit=crop&w=640&q=75",
        "section": section,
        "caption": caption,
    }


ARCHITECTURAL_GALLERIES: Dict[str, List[dict]] = {
    "ikoyi_villa": [
        _unsplash_photo("photo-1600596542815-ffad4c1539a9", "Exterior", "Cantilevered concrete and glass facade with evening landscape lighting"),
        _unsplash_photo("photo-1600585154340-be6161a56a0c", "Exterior", "Private courtyard approach and manicured lawn"),
        _unsplash_photo("photo-1600607687939-ce8a6c25118c", "Living Room", "Double-height formal living room opening onto the terrace"),
        _unsplash_photo("photo-1600210492486-724fe5c67fb0", "Living Room", "Sunlit lounge with custom oak millwork"),
        _unsplash_photo("photo-1600566753190-17f0baa2a6c3", "Kitchen", "Minimalist chef's kitchen with waterfall stone island"),
        _unsplash_photo("photo-1556911220-bff31c812dba", "Kitchen", "Dry prep pantry with integrated Gaggenau appliances"),
        _unsplash_photo("photo-1616594039964-ae9021a400a0", "Primary Bedroom", "Primary suite with floor-to-ceiling terrace glazing"),
        _unsplash_photo("photo-1617325247661-675ab4b64ae2", "Primary Bedroom", "Walk-in dressing gallery and lounge corner"),
        _unsplash_photo("photo-1600566752355-35792bedcfea", "Bathroom", "Travertine primary bath with freestanding soaking tub"),
        _unsplash_photo("photo-1613490493576-7fde63acd811", "Pool & Outdoor", "Private lap pool and shaded outdoor dining deck"),
    ],
    "banana_penthouse": [
        _unsplash_photo("photo-1600585154526-990dced4db0d", "Exterior", "Waterfront tower facade and private arrival court"),
        _unsplash_photo("photo-1600573472592-401b489a3cdc", "Living Room", "Full-floor lagoon-view reception and entertaining salon"),
        _unsplash_photo("photo-1600607687644-c7171b42498f", "Living Room", "Evening lounge overlooking Banana Island waterfront"),
        _unsplash_photo("photo-1556909114-f6e7ad7d3136", "Kitchen", "Miele show kitchen with matte bronze cabinetry"),
        _unsplash_photo("photo-1617806118233-18e1de247200", "Dining Area", "Ten-seat sculptural dining space"),
        _unsplash_photo("photo-1616594039964-ae9021a400a0", "Primary Bedroom", "Corner primary suite with panoramic sunrise views"),
        _unsplash_photo("photo-1595526114035-0d45ed16cfbf", "Primary Bedroom", "Private study alcove off the primary suite"),
        _unsplash_photo("photo-1600566752355-35792bedcfea", "Bathroom", "Spa-grade marble en-suite with rain shower"),
        _unsplash_photo("photo-1512917774080-9991f1c4c750", "Balcony & Terrace", "Wraparound sky terrace with plunge pool"),
    ],
    "lekki_duplex": [
        _unsplash_photo("photo-1613490493576-7fde63acd811", "Exterior", "Modernist plaster and teak street elevation"),
        _unsplash_photo("photo-1613977257363-707ba9348227", "Exterior", "Interlocked private compound with dual parking"),
        _unsplash_photo("photo-1600585152220-90363fe7e115", "Living Room", "Open-concept family living space with recessed lighting"),
        _unsplash_photo("photo-1600210492486-724fe5c67fb0", "Living Room", "Upper-floor private family lounge"),
        _unsplash_photo("photo-1600566753376-12c8ab7fb75b", "Kitchen", "Fitted Bosch kitchen with breakfast peninsula"),
        _unsplash_photo("photo-1617325247661-675ab4b64ae2", "Primary Bedroom", "Spacious primary bedroom with private balcony"),
        _unsplash_photo("photo-1595526114035-0d45ed16cfbf", "Bedroom", "Guest bedroom suite with built-in wardrobes"),
        _unsplash_photo("photo-1600585153490-76fb20a32601", "Bathroom", "Contemporary glass-enclosed bathroom"),
    ],
    "vi_shortlet": [
        _unsplash_photo("photo-1522708323590-d24dbb6b0267", "Living Room", "Curated designer living area with warm oak accents"),
        _unsplash_photo("photo-1502672260266-1c1ef2d93688", "Living Room", "Sunlit open-plan loft lounge"),
        _unsplash_photo("photo-1560448204-e02f11c3d0e2", "Kitchen", "Compact gourmet kitchen stocked for extended stays"),
        _unsplash_photo("photo-1560185007-cde436f6a4d0", "Primary Bedroom", "Hotel-grade king suite with blackout drapery"),
        _unsplash_photo("photo-1560185127-6ed189bf02f4", "Primary Bedroom", "Secondary en-suite bedroom"),
        _unsplash_photo("photo-1600566752355-35792bedcfea", "Bathroom", "Walk-in rain shower and backlit vanity"),
        _unsplash_photo("photo-1497366811353-6870744d04b2", "Workspace", "Dedicated Starlink-ready executive desk nook"),
    ],
    "maitama_villa": [
        _unsplash_photo("photo-1600047509807-ba8f99d2cdde", "Exterior", "Diplomatic-grade limestone villa entrance"),
        _unsplash_photo("photo-1600566753086-00f18fb6b3ea", "Exterior", "Landscaped garden pavilion and arrival drive"),
        _unsplash_photo("photo-1600585154084-4e5fe7c39198", "Living Room", "Grand formal reception with travertine floors"),
        _unsplash_photo("photo-1600607687920-4e2a09cf159d", "Living Room", "Garden-facing sitting room"),
        _unsplash_photo("photo-1617806118233-18e1de247200", "Dining Area", "Formal diplomatic dining room"),
        _unsplash_photo("photo-1556911220-bff31c812dba", "Kitchen", "Commercial-grade catering and family kitchen"),
        _unsplash_photo("photo-1616594039964-ae9021a400a0", "Primary Bedroom", "Primary wing bedroom overlooking manicured lawns"),
        _unsplash_photo("photo-1600573472550-8090b5e0745e", "Pool & Outdoor", "Outdoor pavilion and shaded terrace"),
    ],
    "commercial": [
        _unsplash_photo("photo-1486406146926-c627a92ad1ab", "Exterior", "Grade-A curtain-wall corporate tower facade"),
        _unsplash_photo("photo-1497366216548-37526070297c", "Workspace", "Open-plan raised-floor executive workspace"),
        _unsplash_photo("photo-1497366811353-6870744d04b2", "Workspace", "Acoustic collaboration zones with natural daylight"),
        _unsplash_photo("photo-1497215842964-222b430dc094", "Workspace", "Private executive offices"),
        _unsplash_photo("photo-1504384308090-c894fdcc538d", "Conference Room", "Boardroom and client presentation suite"),
    ],
    "land_plot": [
        _unsplash_photo("photo-1500382017468-9049fed747ef", "Exterior", "Cleared dry corner plot with dual road frontage"),
        _unsplash_photo("photo-1513584684374-8bab748fbf90", "Exterior", "Surrounding residential streetscape"),
        _unsplash_photo("photo-1449844908441-8829872d2607", "Site & Surroundings", "Neighborhood access corridor and drainage"),
    ],
    # 7 additional galleries for ₦300k–₦50M inventory
    "budget_studio": [
        _unsplash_photo("photo-1536376072261-38c75010e6c9", "Living Room", "Compact bright studio layout with tiled floors"),
        _unsplash_photo("photo-1505693416388-ac5ce068fe85", "Primary Bedroom", "Clean sleeping alcove with cross ventilation"),
        _unsplash_photo("photo-1556912172-45b7abe8b7e1", "Kitchen", "Fitted kitchenette with overhead cabinets"),
        _unsplash_photo("photo-1584622650111-993a426fbf0a", "Bathroom", "Modern ceramic-tiled shower room"),
        _unsplash_photo("photo-1545324418-cc1a3fa10c00", "Exterior", "Secure gated apartment block with prepaid meters"),
    ],
    "urban_apartment": [
        _unsplash_photo("photo-1545324418-cc1a3fa10c00", "Exterior", "Multi-unit residential block with paved parking bay"),
        _unsplash_photo("photo-1502672260266-1c1ef2d93688", "Living Room", "Airy reception room with POP ceiling lighting"),
        _unsplash_photo("photo-1560448204-e02f11c3d0e2", "Kitchen", "Tiled kitchen with granite worktop and exit balcony"),
        _unsplash_photo("photo-1560185007-cde436f6a4d0", "Primary Bedroom", "En-suite primary bedroom with wardrobe"),
        _unsplash_photo("photo-1560185127-6ed189bf02f4", "Bedroom", "Bright secondary bedroom"),
        _unsplash_photo("photo-1600585153490-76fb20a32601", "Bathroom", "Clean walk-in shower bath"),
    ],
    "serviced_flat": [
        _unsplash_photo("photo-1522708323590-d24dbb6b0267", "Living Room", "Furnished serviced living room with smart TV setup"),
        _unsplash_photo("photo-1493809842364-78817add7ffb", "Living Room", "Dining nook and bright balcony doors"),
        _unsplash_photo("photo-1556909114-f6e7ad7d3136", "Kitchen", "Full-height cabinetry and heat extractor"),
        _unsplash_photo("photo-1616594039964-ae9021a400a0", "Primary Bedroom", "Queen suite with crisp linens and split AC"),
        _unsplash_photo("photo-1584622650111-993a426fbf0a", "Bathroom", "Glass shower enclosure and vanity"),
    ],
    "modern_terrace": [
        _unsplash_photo("photo-1580587771525-78b9dba3b914", "Exterior", "Contemporary row terrace facade with private gate"),
        _unsplash_photo("photo-1600585152220-90363fe7e115", "Living Room", "Ground-floor family living and dining area"),
        _unsplash_photo("photo-1600566753376-12c8ab7fb75b", "Kitchen", "Fitted kitchen with pantry storage"),
        _unsplash_photo("photo-1617325247661-675ab4b64ae2", "Primary Bedroom", "Primary bedroom opening onto front balcony"),
        _unsplash_photo("photo-1595526114035-0d45ed16cfbf", "Bedroom", "Family lounge and secondary bedroom"),
        _unsplash_photo("photo-1600585153490-76fb20a32601", "Bathroom", "Contemporary fitted bathroom"),
    ],
    "family_bungalow": [
        _unsplash_photo("photo-1568605114967-8130f3a36994", "Exterior", "Single-storey family bungalow on fenced plot"),
        _unsplash_photo("photo-1570129477492-45c003edd2be", "Exterior", "Paved front compound with carport"),
        _unsplash_photo("photo-1600210492486-724fe5c67fb0", "Living Room", "Wide sitting room with dining alcove"),
        _unsplash_photo("photo-1556912172-45b7abe8b7e1", "Kitchen", "Spacious family kitchen with rear exit"),
        _unsplash_photo("photo-1560185007-cde436f6a4d0", "Primary Bedroom", "En-suite master bedroom"),
    ],
    "suburban_duplex": [
        _unsplash_photo("photo-1613977257363-707ba9348227", "Exterior", "Semi-detached duplex with stamped concrete driveway"),
        _unsplash_photo("photo-1600585154340-be6161a56a0c", "Exterior", "Gated residential estate street view"),
        _unsplash_photo("photo-1600607687939-ce8a6c25118c", "Living Room", "Double-aspect living room with recessed ceiling"),
        _unsplash_photo("photo-1600566753190-17f0baa2a6c3", "Kitchen", "Island kitchen with integrated oven"),
        _unsplash_photo("photo-1617325247661-675ab4b64ae2", "Primary Bedroom", "Master suite with walk-in closet"),
        _unsplash_photo("photo-1600566752355-35792bedcfea", "Bathroom", "Modern porcelain bathroom"),
    ],
    "retail_office": [
        _unsplash_photo("photo-1497366216548-37526070297c", "Workspace", "Bright commercial suite ready for partitioning"),
        _unsplash_photo("photo-1497215842964-222b430dc094", "Workspace", "Client reception and private office bay"),
        _unsplash_photo("photo-1497366811353-6870744d04b2", "Workspace", "Shared workfloor with dedicated AC ducting"),
        _unsplash_photo("photo-1486406146926-c627a92ad1ab", "Exterior", "Commercial plaza frontage with visitor parking"),
    ],
}

ARCHITECTURAL_PHOTOS: Dict[str, List[str]] = {
    key: [photo["url"] for photo in photos]
    for key, photos in ARCHITECTURAL_GALLERIES.items()
}

SEEDED_PROPERTY_GALLERY_MAP: Dict[str, str] = {
    "prop-ikoyi-1": "ikoyi_villa",
    "prop-banana-2": "banana_penthouse",
    "prop-lekki-3": "lekki_duplex",
    "prop-vi-4": "vi_shortlet",
    "prop-maitama-5": "maitama_villa",
    "prop-guzape-6": "lekki_duplex",
    "prop-vi-comm-7": "commercial",
    "prop-land-8": "land_plot",
    "prop-review-9": "ikoyi_villa",
    "prop-changes-10": "maitama_villa",
    "prop-draft-11": "lekki_duplex",
    "prop-sold-12": "lekki_duplex",
    "prop-rented-13": "vi_shortlet",
}


def select_gallery(
    property_type: str,
    listing_type: str,
    price_ngn: int,
    variant_idx: int,
) -> List[dict]:
    """Select an appropriate photo gallery and rotate cover image deterministically."""
    if listing_type == "land" or property_type == "land_plot":
        key = "land_plot"
    elif listing_type == "commercial" or property_type == "commercial_space":
        key = "commercial" if price_ngn >= 15_000_000 else "retail_office"
    elif listing_type == "shortlet":
        key = "vi_shortlet" if variant_idx % 2 == 0 else "serviced_flat"
    elif property_type == "studio":
        key = "budget_studio"
    elif property_type == "apartment":
        if price_ngn < 1_800_000:
            key = "budget_studio" if variant_idx % 2 == 0 else "urban_apartment"
        elif price_ngn < 10_000_000:
            key = "urban_apartment" if variant_idx % 2 == 0 else "serviced_flat"
        else:
            key = "serviced_flat"
    elif property_type == "terrace":
        key = "modern_terrace"
    elif property_type == "penthouse":
        key = "banana_penthouse" if price_ngn >= 25_000_000 else "serviced_flat"
    elif property_type == "villa":
        key = "maitama_villa" if variant_idx % 2 == 0 else "ikoyi_villa"
    elif property_type == "detached_house":
        if price_ngn <= 20_000_000:
            key = "family_bungalow"
        else:
            key = "suburban_duplex" if variant_idx % 2 == 0 else "ikoyi_villa"
    else:  # duplex
        if price_ngn <= 12_000_000:
            key = "family_bungalow" if variant_idx % 3 == 0 else "suburban_duplex"
        else:
            key = "lekki_duplex" if variant_idx % 2 == 0 else "suburban_duplex"

    photos = list(ARCHITECTURAL_GALLERIES[key])
    # Rotate only among the first 2-3 items so the cover stays architectural/interior-appropriate
    rot = variant_idx % min(3, len(photos))
    if rot:
        photos = photos[rot:] + photos[:rot]
    return [dict(item) for item in photos]
