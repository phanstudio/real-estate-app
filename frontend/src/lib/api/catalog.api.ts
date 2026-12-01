import type { AdminAnalytics, AreaSuggestion, CatalogPayload, StudioAnalytics } from "../../types";
import { apiRequest, buildQuery } from "./client";

export const catalogApi = {
  getCatalog: () => apiRequest<CatalogPayload>("/api/catalog/locations"),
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
