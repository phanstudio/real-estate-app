import type { UserSummary } from "./auth";

export type ListingType = "buy" | "rent" | "shortlet" | "land" | "off_plan" | "commercial";
export type RentPeriod = "one_time" | "yearly" | "monthly" | "nightly";
export type FurnishingType = "unfurnished" | "semi_furnished" | "furnished";
export type PropertyStatus =
  | "draft"
  | "pending_review"
  | "changes_requested"
  | "rejected"
  | "published"
  | "reserved"
  | "sold"
  | "rented";

export interface PropertyReviewLog {
  id: string;
  property_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: string;
  from_status: string;
  to_status: string;
  notes: string;
  created_at: string;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  listing_type: ListingType;
  property_type: string;
  price_ngn: number;
  rent_period: RentPeriod;
  agency_fee_ngn: number;
  legal_fee_ngn: number;
  caution_fee_ngn: number;
  service_charge_ngn: number;
  total_initial_ngn: number;
  state: string;
  city: string;
  area: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  toilets: number;
  parking_spaces: number;
  floors: number;
  area_sqm: number;
  furnishing: FurnishingType;
  amenities: string[];
  images: string[];
  title_document_type: string;
  title_document_url?: string | null;
  title_verified: boolean;
  created_by_id: string;
  landlord_id?: string | null;
  agent_id?: string | null;
  status: PropertyStatus;
  review_notes?: string | null;
  reviewed_by_id?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
  published_at?: string | null;
  is_featured: boolean;
  views_count: number;
  created_at: string;
  updated_at: string;
  creator?: UserSummary | null;
  landlord?: UserSummary | null;
  agent?: UserSummary | null;
}

export interface PropertyDetail extends Property {
  review_logs: PropertyReviewLog[];
}

export interface PropertyPayload {
  title: string;
  summary: string;
  description: string;
  listing_type: ListingType;
  property_type: string;
  price_ngn: number;
  rent_period: RentPeriod;
  agency_fee_ngn: number;
  legal_fee_ngn: number;
  caution_fee_ngn: number;
  service_charge_ngn: number;
  state: string;
  city: string;
  area: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  toilets: number;
  parking_spaces: number;
  floors: number;
  area_sqm: number;
  furnishing: FurnishingType;
  amenities: string[];
  images: string[];
  title_document_type: string;
  title_document_url?: string | null;
  landlord_id?: string | null;
  agent_id?: string | null;
  submit_for_review?: boolean;
}

export interface PropertyFilters {
  listing_type?: string;
  property_type?: string;
  state?: string;
  city?: string;
  area?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  furnishing?: string;
  title_verified?: boolean;
  featured_only?: boolean;
  q?: string;
  sort?: string;
}
