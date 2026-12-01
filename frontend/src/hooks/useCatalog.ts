import { useEffect, useState } from "react";
import { catalogApi } from "../lib/api";
import type { CatalogPayload } from "../types";

const DEFAULT_CATALOG: CatalogPayload = {
  locations: [],
  listing_types: [
    { value: "buy", label: "Buy" },
    { value: "rent", label: "Rent" },
    { value: "shortlet", label: "Shortlet" },
    { value: "land", label: "Land" },
    { value: "off_plan", label: "Off-Plan" },
    { value: "commercial", label: "Commercial" },
  ],
  property_types: [
    { value: "duplex", label: "Duplex" },
    { value: "detached_house", label: "Detached House" },
    { value: "apartment", label: "Apartment" },
    { value: "terrace", label: "Terrace" },
    { value: "penthouse", label: "Penthouse" },
    { value: "studio", label: "Studio" },
    { value: "villa", label: "Villa" },
    { value: "land_plot", label: "Land Plot" },
    { value: "commercial_space", label: "Commercial Space" },
  ],
  title_document_types: [
    { value: "c_of_o", label: "Certificate of Occupancy (C of O)" },
    { value: "governors_consent", label: "Governor's Consent" },
    { value: "deed_of_assignment", label: "Deed of Assignment" },
    { value: "gazette", label: "Official Gazette" },
    { value: "registered_survey", label: "Registered Survey Plan" },
    { value: "excision", label: "Excision" },
  ],
  furnishing_options: [
    { value: "unfurnished", label: "Unfurnished" },
    { value: "semi_furnished", label: "Semi-Furnished" },
    { value: "furnished", label: "Fully Furnished" },
  ],
  amenities: [],
};

let cachedCatalog: CatalogPayload | null = null;

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogPayload>(cachedCatalog ?? DEFAULT_CATALOG);
  const [loading, setLoading] = useState(!cachedCatalog);

  useEffect(() => {
    if (cachedCatalog) return;
    let active = true;
    catalogApi
      .getCatalog()
      .then((data) => {
        cachedCatalog = data;
        if (active) setCatalog(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { catalog, loading };
}
