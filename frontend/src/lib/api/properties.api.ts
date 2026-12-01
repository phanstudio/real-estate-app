import type {
  Property,
  PropertyDetail,
  PropertyFilters,
  PropertyPayload,
} from "../../types";
import { apiRequest, buildQuery } from "./client";

export const propertiesApi = {
  listPublic: (filters: PropertyFilters = {}) =>
    apiRequest<Property[]>(
      `/api/properties${buildQuery(filters as Record<string, string | number | boolean | undefined>)}`,
    ),
  listMine: (status?: string) =>
    apiRequest<Property[]>(`/api/properties/mine${buildQuery({ status })}`),
  listAdminAll: (params: { status?: string; listing_type?: string; q?: string } = {}) =>
    apiRequest<Property[]>(`/api/properties/admin/all${buildQuery(params)}`),
  listReviewQueue: (status = "pending_review") =>
    apiRequest<PropertyDetail[]>(`/api/properties/admin/review-queue${buildQuery({ status })}`),
  getDetail: (idOrSlug: string, incrementView = false) =>
    apiRequest<PropertyDetail>(
      `/api/properties/${idOrSlug}${buildQuery({ increment_view: incrementView || undefined })}`,
    ),
  create: (payload: PropertyPayload) =>
    apiRequest<PropertyDetail>("/api/properties", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Partial<PropertyPayload> & { is_featured?: boolean }) =>
    apiRequest<PropertyDetail>(`/api/properties/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  submitForReview: (id: string) =>
    apiRequest<PropertyDetail>(`/api/properties/${id}/submit`, { method: "POST" }),
  review: (
    id: string,
    payload: {
      decision: "approve" | "request_changes" | "reject";
      notes: string;
      title_verified?: boolean;
    },
  ) =>
    apiRequest<PropertyDetail>(`/api/properties/${id}/review`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteDraft: (id: string) =>
    apiRequest<void>(`/api/properties/${id}`, { method: "DELETE" }),
};
