from typing import List

from .property_builder import PropertySpec

_CITY = "Abuja Municipal"


def _abuja(
    area: str,
    title: str,
    listing_type: str,
    property_type: str,
    price_ngn: int,
    rent_period: str,
    bedrooms: int,
    bathrooms: int,
    area_sqm: int,
    furnishing: str = "unfurnished",
    title_doc: str = "c_of_o",
    title_verified: bool = True,
    agent_id: str = "u-agent-4",
    landlord_id: str = "u-landlord-3",
    status: str = "published",
    is_featured: bool = False,
    floors: int = 1,
) -> PropertySpec:
    return PropertySpec(
        state="Abuja (FCT)",
        city=_CITY,
        area=area,
        title=title,
        listing_type=listing_type,
        property_type=property_type,
        price_ngn=price_ngn,
        rent_period=rent_period,
        bedrooms=bedrooms,
        bathrooms=bathrooms,
        area_sqm=area_sqm,
        furnishing=furnishing,
        title_document_type=title_doc,
        title_verified=title_verified,
        agent_id=agent_id,
        landlord_id=landlord_id,
        status=status,
        is_featured=is_featured,
        floors=floors,
    )


ABUJA_SPECS: List[PropertySpec] = [
    # --- Gwarinpa (8) ---
    _abuja("Gwarinpa", "3rd Avenue Compact Studio Flat", "rent", "studio", 650_000, "yearly", 1, 1, 36, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Gwarinpa", "6th Avenue 1-Bed Garden Annex", "rent", "apartment", 1_250_000, "yearly", 1, 1, 58, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Gwarinpa", "Setraco Gate 2-Bed Family Flat", "rent", "apartment", 2_600_000, "yearly", 2, 2, 112, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3", is_featured=True),
    _abuja("Gwarinpa", "1st Avenue 3-Bed Terrace Lease", "rent", "terrace", 4_800_000, "yearly", 3, 3, 185, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-3", floors=2),
    _abuja("Gwarinpa", "4th Avenue Commercial Corner Shop", "commercial", "commercial_space", 3_500_000, "yearly", 0, 2, 85, "unfurnished", "c_of_o", True, "u-agent-6", "u-landlord-3"),
    _abuja("Gwarinpa", "Charley Boy Axis 2-Bed Bungalow", "buy", "detached_house", 24_000_000, "one_time", 2, 2, 175, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Gwarinpa", "Gwarinpa Extension 3-Bed Terrace", "buy", "terrace", 38_500_000, "one_time", 3, 3, 210, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Gwarinpa", "5th Avenue 4-Bed Family Duplex", "buy", "duplex", 49_000_000, "one_time", 4, 4, 260, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),

    # --- Lifecamp (7) ---
    _abuja("Lifecamp", "Lifecamp Studio Work-Live Loft", "rent", "studio", 750_000, "yearly", 1, 1, 38, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Lifecamp", "Brains & Hammers 1-Bed Mini Flat", "rent", "apartment", 1_600_000, "yearly", 1, 1, 62, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Lifecamp", "Fish Market Axis 2-Bed Flat", "rent", "apartment", 3_200_000, "yearly", 2, 2, 118, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Lifecamp", "Efab Metropolis 3-Bed Terrace", "rent", "terrace", 5_500_000, "yearly", 3, 3, 190, "semi_furnished", "c_of_o", True, "u-agent-6", "u-landlord-3", floors=2),
    _abuja("Lifecamp", "Lifecamp 500m² Fenced Plot", "land", "land_plot", 19_500_000, "one_time", 0, 0, 500, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Lifecamp", "Cedar Crest 2-Bed Off-Plan Unit", "off_plan", "apartment", 26_500_000, "one_time", 2, 2, 125, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-2"),
    _abuja("Lifecamp", "Lifecamp Ridge 3-Bed Semi-Detached", "buy", "duplex", 44_000_000, "one_time", 3, 4, 235, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),

    # --- Jabi (7) ---
    _abuja("Jabi", "Jabi Lake View Studio Shortlet", "shortlet", "studio", 340_000, "monthly", 1, 1, 46, "furnished", "c_of_o", True, "u-agent-4", "u-landlord-2"),
    _abuja("Jabi", "Obafemi Awolowo Way 1-Bed Flat", "rent", "apartment", 2_200_000, "yearly", 1, 1, 68, "semi_furnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Jabi", "Jabi Lakeside 2-Bed Residence", "rent", "apartment", 5_200_000, "yearly", 2, 2, 130, "semi_furnished", "c_of_o", True, "u-agent-4", "u-landlord-2", is_featured=True),
    _abuja("Jabi", "Jabi Plaza Retail & Studio Suite", "commercial", "commercial_space", 7_500_000, "yearly", 0, 2, 110, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Jabi", "Bala Sokoto 3-Bed Terrace", "rent", "terrace", 9_800_000, "yearly", 3, 3, 200, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Jabi", "Jabi Park 2-Bed Starter Condo", "buy", "apartment", 34_500_000, "one_time", 2, 2, 128, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-2"),
    _abuja("Jabi", "Jabi Courtyard 3-Bed Terrace", "buy", "terrace", 47_000_000, "one_time", 3, 4, 215, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2, status="reserved"),

    # --- Wuse II (6) ---
    _abuja("Wuse II", "Adetokunbo Ademola Studio Suite", "shortlet", "studio", 410_000, "monthly", 1, 1, 52, "furnished", "c_of_o", True, "u-agent-4", "u-landlord-2"),
    _abuja("Wuse II", "Aminu Kano 1-Bed Serviced Flat", "rent", "apartment", 4_200_000, "yearly", 1, 1, 74, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Wuse II", "Wuse II Boutique Advisory Office", "commercial", "commercial_space", 11_000_000, "yearly", 0, 2, 140, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Wuse II", "Banga Street 2-Bed Apartment", "rent", "apartment", 8_500_000, "yearly", 2, 2, 136, "semi_furnished", "c_of_o", True, "u-agent-4", "u-landlord-2"),
    _abuja("Wuse II", "Kumasi Annex 3-Bed Residence", "rent", "apartment", 15_000_000, "yearly", 3, 3, 195, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Wuse II", "Wuse II Executive 2-Bed Off-Plan", "off_plan", "apartment", 46_500_000, "one_time", 2, 2, 140, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),

    # --- Guzape (6) ---
    _abuja("Guzape", "Guzape Hillside 1-Bed Loft", "rent", "apartment", 2_800_000, "yearly", 1, 1, 68, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Guzape", "Valley View 2-Bed Serviced Flat", "rent", "apartment", 7_200_000, "yearly", 2, 2, 138, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Guzape", "Guzape 400m² Elevated Crest Plot", "land", "land_plot", 32_000_000, "one_time", 0, 0, 400, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Guzape", "Guzape Ridge 3-Bed Terrace Lease", "rent", "terrace", 14_500_000, "yearly", 3, 4, 220, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-2", floors=2),
    _abuja("Guzape", "Guzape Summit 2-Bed Off-Plan", "off_plan", "terrace", 39_000_000, "one_time", 2, 3, 165, "unfurnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Guzape", "Aso Rock Vista 3-Bed Terrace", "buy", "terrace", 50_000_000, "one_time", 3, 4, 230, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2, is_featured=True),

    # --- Katampe Extension (6) ---
    _abuja("Katampe Extension", "Katampe Hill 1-Bed Annex Flat", "rent", "apartment", 1_750_000, "yearly", 1, 1, 60, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Katampe Extension", "Diplomatic Zone 2-Bed Flat", "rent", "apartment", 4_400_000, "yearly", 2, 2, 122, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-3"),
    _abuja("Katampe Extension", "Katampe 500m² Terraced Plot", "land", "land_plot", 22_000_000, "one_time", 0, 0, 500, "unfurnished", "c_of_o", True, "u-agent-6", "u-landlord-3"),
    _abuja("Katampe Extension", "Sunset Ridge 3-Bed Off-Plan", "off_plan", "terrace", 31_500_000, "one_time", 3, 3, 195, "unfurnished", "c_of_o", True, "u-agent-4", "u-landlord-2", floors=2),
    _abuja("Katampe Extension", "Katampe View 3-Bed Terrace", "buy", "terrace", 41_500_000, "one_time", 3, 3, 210, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Katampe Extension", "Katampe Crest 4-Bed Duplex", "buy", "duplex", 48_000_000, "one_time", 4, 4, 265, "unfurnished", "c_of_o", False, "u-agent-2", "u-landlord-2", floors=2, status="pending_review"),

    # --- Asokoro (4) ---
    _abuja("Asokoro", "Asokoro Extension 1-Bed Guest Flat", "rent", "apartment", 3_900_000, "yearly", 1, 1, 72, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Asokoro", "Aso Drive 2-Bed Garden Flat", "rent", "apartment", 9_500_000, "yearly", 2, 2, 145, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Asokoro", "Asokoro Diplomatic 3-Bed Lease", "rent", "terrace", 21_000_000, "yearly", 3, 4, 240, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Asokoro", "Yakubu Gowon Consultancy Suite", "commercial", "commercial_space", 17_500_000, "yearly", 0, 3, 195, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),

    # --- Maitama (4) ---
    _abuja("Maitama", "Gana Street 1-Bed Shortlet Suite", "shortlet", "apartment", 550_000, "monthly", 1, 1, 66, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Maitama", "Maitama 2-Bed Diplomatic Flat", "rent", "apartment", 13_500_000, "yearly", 2, 3, 155, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
    _abuja("Maitama", "Aguiyi Ironsi 3-Bed Villa Wing", "rent", "villa", 28_000_000, "yearly", 3, 4, 280, "semi_furnished", "c_of_o", True, "u-agent-2", "u-landlord-2", floors=2),
    _abuja("Maitama", "Maitama Corporate Lounge Suite", "commercial", "commercial_space", 26_000_000, "yearly", 0, 3, 240, "furnished", "c_of_o", True, "u-agent-2", "u-landlord-2"),
]
