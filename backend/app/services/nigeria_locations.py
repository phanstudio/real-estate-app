from typing import Any, Dict, List

NIGERIA_LOCATIONS: List[Dict[str, Any]] = [
    {
        "state": "Lagos",
        "cities": [
            {
                "city": "Lagos Island & Eti-Osa",
                "areas": [
                    "Ikoyi",
                    "Banana Island",
                    "Victoria Island",
                    "Lekki Phase 1",
                    "Ikate",
                    "Chevron",
                    "Ajah",
                    "VGC",
                    "Oniru",
                ],
            },
            {
                "city": "Lagos Mainland",
                "areas": [
                    "Ikeja GRA",
                    "Yaba",
                    "Surulere",
                    "Gbagada",
                    "Maryland",
                    "Magodo Phase 2",
                    "Ogudu",
                ],
            },
        ],
    },
    {
        "state": "Abuja (FCT)",
        "cities": [
            {
                "city": "Abuja Municipal",
                "areas": [
                    "Maitama",
                    "Asokoro",
                    "Guzape",
                    "Wuse II",
                    "Gwarinpa",
                    "Jabi",
                    "Katampe Extension",
                    "Lifecamp",
                ],
            }
        ],
    },
    {
        "state": "Rivers",
        "cities": [
            {
                "city": "Port Harcourt",
                "areas": ["Old GRA", "New GRA", "Peter Odili Road", "Woji", "Rumuola"],
            }
        ],
    },
    {
        "state": "Oyo",
        "cities": [
            {
                "city": "Ibadan",
                "areas": ["Bodija", "Jericho GRA", "Akobo", "Oluyole Estate", "Alalubosa GRA"],
            }
        ],
    },
    {
        "state": "Ogun",
        "cities": [
            {
                "city": "Abeokuta & Ibafo",
                "areas": ["Oke-Mosan", "Ibara GRA", "Mowe-Ofada", "Sagamu Interchange"],
            }
        ],
    },
    {
        "state": "Enugu",
        "cities": [
            {
                "city": "Enugu",
                "areas": ["Independence Layout", "New Haven", "GRA Enugu", "Golf Estate"],
            }
        ],
    },
    {
        "state": "Kano",
        "cities": [
            {
                "city": "Kano",
                "areas": ["Nassarawa GRA", "Tarauni", "Bompai"],
            }
        ],
    },
]

LISTING_TYPES: List[Dict[str, str]] = [
    {"value": "buy", "label": "Buy", "description": "Outright residential or investment purchase"},
    {"value": "rent", "label": "Rent", "description": "Annual or multi-year residential lease"},
    {"value": "shortlet", "label": "Shortlet", "description": "Serviced nightly & weekly stays"},
    {"value": "land", "label": "Land", "description": "Titled residential or commercial plots"},
    {"value": "off_plan", "label": "Off-Plan", "description": "New developments under construction"},
    {"value": "commercial", "label": "Commercial", "description": "Office towers, retail & warehouses"},
]

PROPERTY_TYPES: List[Dict[str, str]] = [
    {"value": "duplex", "label": "Duplex"},
    {"value": "detached_house", "label": "Detached House"},
    {"value": "apartment", "label": "Apartment"},
    {"value": "terrace", "label": "Terrace"},
    {"value": "penthouse", "label": "Penthouse"},
    {"value": "studio", "label": "Studio"},
    {"value": "villa", "label": "Villa"},
    {"value": "land_plot", "label": "Land Plot"},
    {"value": "commercial_space", "label": "Commercial Space"},
]

TITLE_DOCUMENT_TYPES: List[Dict[str, str]] = [
    {"value": "c_of_o", "label": "Certificate of Occupancy (C of O)"},
    {"value": "governors_consent", "label": "Governor's Consent"},
    {"value": "deed_of_assignment", "label": "Deed of Assignment"},
    {"value": "gazette", "label": "Official Gazette"},
    {"value": "registered_survey", "label": "Registered Survey Plan"},
    {"value": "excision", "label": "Excision"},
]

FURNISHING_OPTIONS: List[Dict[str, str]] = [
    {"value": "unfurnished", "label": "Unfurnished"},
    {"value": "semi_furnished", "label": "Semi-Furnished"},
    {"value": "furnished", "label": "Fully Furnished"},
]

AMENITIES_CATALOG: List[str] = [
    "24/7 Power Supply",
    "Solar Inverter Hybrid",
    "Gated Estate Security",
    "CCTV Surveillance",
    "Swimming Pool",
    "Fitted Kitchen",
    "Boys' Quarters (BQ)",
    "Smart Home Automation",
    "Elevator",
    "Gym & Wellness",
    "Water Treatment Plant",
    "Cinema Room",
    "Rooftop Terrace",
    "Interlocked Access Road",
    "Ample Parking",
    "Fibre Internet Ready",
]


def get_catalog_payload() -> Dict[str, Any]:
    return {
        "locations": NIGERIA_LOCATIONS,
        "listing_types": LISTING_TYPES,
        "property_types": PROPERTY_TYPES,
        "title_document_types": TITLE_DOCUMENT_TYPES,
        "furnishing_options": FURNISHING_OPTIONS,
        "amenities": AMENITIES_CATALOG,
    }
