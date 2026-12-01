export interface CityCatalogItem {
  city: string;
  areas: string[];
}

export interface StateCatalogItem {
  state: string;
  cities: CityCatalogItem[];
}

export interface CatalogChoice {
  value: string;
  label: string;
  description?: string;
}

export interface PopularAreaItem {
  area: string;
  city: string;
  state: string;
}

export interface SearchableLocation {
  type: "area" | "city" | "state";
  label: string;
  area?: string | null;
  city?: string | null;
  state: string;
  count: number;
}

export interface ActiveMarket {
  state: string;
  listing_count: number;
  areas: string[];
}

export interface CatalogPayload {
  locations: StateCatalogItem[];
  popular_areas?: PopularAreaItem[];
  area_coordinates?: Record<string, { latitude: number; longitude: number }>;
  active_markets?: ActiveMarket[];
  searchable_locations?: SearchableLocation[];
  listing_types: CatalogChoice[];
  property_types: CatalogChoice[];
  title_document_types: CatalogChoice[];
  furnishing_options: CatalogChoice[];
  amenities: string[];
}

export interface AdminAnalytics {
  gmv_ngn: number;
  closed_deals_count: number;
  pending_review_count: number;
  pending_deal_verifications: number;
  published_count: number;
  draft_count: number;
  sold_or_rented_count: number;
  total_users: number;
  total_views: number;
  status_breakdown: Record<string, number>;
  state_breakdown: { state: string; count: number }[];
}

export interface StudioAnalytics {
  total_listings: number;
  draft_count: number;
  pending_review_count: number;
  changes_requested_count: number;
  published_count: number;
  closed_count: number;
  total_views: number;
  portfolio_value_ngn: number;
  closed_volume_ngn: number;
  active_offers_count: number;
  upcoming_inspections_count: number;
  views_series: { label: string; views: number }[];
}
