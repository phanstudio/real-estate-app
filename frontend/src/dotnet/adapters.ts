import type { Listing } from "./contracts";
import type { PropertyDetail } from "../types";
// Only public display fields are adapted. IDs remain .NET UUIDs; no second data store.
export function toCard(p: Listing): PropertyDetail {
  return {
    id: p.id,
    slug: p.id,
    title: p.title,
    summary: p.description,
    description: p.description,
    listing_type: p.listingType === "sale" ? "buy" : "rent",
    property_type: p.propertyType,
    price_ngn: p.price,
    rent_period: p.rentPeriod ?? "one_time",
    agency_fee_ngn: 0,
    legal_fee_ngn: 0,
    caution_fee_ngn: 0,
    service_charge_ngn: 0,
    total_initial_ngn: p.price,
    state: p.location.region,
    city: p.location.city,
    area: p.location.neighborhood,
    address: p.location.streetAddress ?? "",
    latitude: p.location.mapPoint?.latitude,
    longitude: p.location.mapPoint?.longitude,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    toilets: 0,
    parking_spaces: 0,
    floors: 0,
    area_sqm: p.areaSquareMetres,
    furnishing: "unfurnished",
    amenities: p.amenityIds,
    images: p.images.map((i) => i.url),
    title_document_type: "",
    title_verified: false,
    created_by_id: p.ownerId ?? "",
    status:
      p.status === "closed"
        ? p.listingType === "rent"
          ? "rented"
          : "sold"
        : p.status,
    review_notes: p.reviewReason,
    published_at: p.publishedAt,
    is_featured: false,
    views_count: 0,
    created_at: p.publishedAt ?? "",
    updated_at: "",
    review_logs: [],
    inspection_fee_ngn: p.inspection?.fee,
    inspection_mode: p.inspection ? "optional" : "disabled",
  };
}
