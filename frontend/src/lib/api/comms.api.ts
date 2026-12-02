import type {
  InquiryMessage,
  InquiryThread,
  Role,
  UserPublic,
  UserSummary,
} from "../../types";
import { API_BASE, apiRequest, buildQuery, getToken } from "./client";

export const usersApi = {
  directory: (role?: Role) =>
    apiRequest<UserSummary[]>(`/api/users/directory${buildQuery({ role })}`),
  listAll: (role?: Role) =>
    apiRequest<UserPublic[]>(`/api/users${buildQuery({ role })}`),
  updateAdmin: (
    id: string,
    payload: {
      role?: Role;
      is_verified_partner?: boolean;
      is_active?: boolean;
      agency_name?: string;
    },
  ) =>
    apiRequest<UserPublic>(`/api/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};

export const inquiriesApi = {
  listThreads: () => apiRequest<InquiryThread[]>("/api/inquiries"),
  startOrGet: (property_id: string, initial_message: string) =>
    apiRequest<InquiryThread>("/api/inquiries", {
      method: "POST",
      body: JSON.stringify({ property_id, initial_message }),
    }),
  listMessages: (threadId: string) =>
    apiRequest<InquiryMessage[]>(`/api/inquiries/${threadId}/messages`),
  sendMessage: (threadId: string, content: string) =>
    apiRequest<InquiryMessage>(`/api/inquiries/${threadId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  socketUrl: (threadId: string): string => {
    const wsBase = API_BASE.replace(/^http/, "ws");
    const token = getToken();
    return `${wsBase}/ws/inquiries/${threadId}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
  },
};

export interface UploadResponse {
  url: string;
  thumbnail_url?: string | null;
  filename: string;
  content_type: string;
  format?: string;
  width?: number;
  height?: number;
  thumb_width?: number;
  thumb_height?: number;
  size_bytes?: number;
  thumb_size_bytes?: number;
}

export const uploadsApi = {
  uploadFile: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<UploadResponse>("/api/uploads", {
      method: "POST",
      body: form,
    });
  },
};
