import type { AdminAnalytics, AreaSuggestion, CatalogPayload, StudioAnalytics } from "../../types";
import { apiRequest, buildQuery } from "./client";

export interface PlaceSuggestion {
  label: string;
  name: string;
  level: string;
  area?: string | null;
  city?: string | null;
  state: string;
  latitude?: number | null;
  longitude?: number | null;
  count: number;
  source: string;
}

export const catalogApi = {
  getCatalog: () => apiRequest<CatalogPayload>("/api/catalog/locations"),
  searchPlaces: (q: string, limit = 8) =>
    apiRequest<{ query: string; places: PlaceSuggestion[] }>(
      `/api/catalog/places${buildQuery({ q, limit })}`,
    ),
  suggestAreas: (q: string, limit = 5) =>
    apiRequest<{ query: string; suggestions: AreaSuggestion[] }>(
      `/api/catalog/area-suggest${buildQuery({ q, limit })}`,
    ),
  nearestArea: (lat: number, lng: number) =>
    apiRequest<{ match: { area: string; city: string; state: string; distance_km: number } | null }>(
      `/api/catalog/nearest-area${buildQuery({ lat, lng })}`,
    ),
  getAdminAnalytics: () => apiRequest<AdminAnalytics>("/api/analytics/admin"),
  getStudioAnalytics: () => apiRequest<StudioAnalytics>("/api/analytics/studio"),
};
