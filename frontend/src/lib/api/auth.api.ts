import type { AuthResponse, RbacConfig, RegisterPayload, UserPublic } from "../../types";
import { apiRequest } from "./client";

export const authApi = {
  getRbac: () => apiRequest<RbacConfig>("/api/auth/rbac"),
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: RegisterPayload) =>
    apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: () => apiRequest<UserPublic>("/api/auth/me"),
  logout: () => apiRequest<void>("/api/auth/logout", { method: "POST" }),
};
