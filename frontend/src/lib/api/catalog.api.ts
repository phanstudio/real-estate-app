import type { AdminAnalytics, CatalogPayload, StudioAnalytics } from "../../types";
import { apiRequest } from "./client";

export const catalogApi = {
  getCatalog: () => apiRequest<CatalogPayload>("/api/catalog/locations"),
  getAdminAnalytics: () => apiRequest<AdminAnalytics>("/api/analytics/admin"),
  getStudioAnalytics: () => apiRequest<StudioAnalytics>("/api/analytics/studio"),
};
