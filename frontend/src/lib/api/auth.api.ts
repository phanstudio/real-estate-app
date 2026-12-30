import type {
  AuthResponse,
  RegisterPayload,
  Role,
  UserPublic,
} from "../../types";
import type { Profile, User } from "../../dotnet/contracts";
import { FALLBACK_RBAC } from "../permissions";
import { apiRequest, getSession, saveSession, type Session } from "./client";
async function me(): Promise<UserPublic> {
  const [u, p] = await Promise.all([
    apiRequest<User>("/api/v1/auth/me"),
    apiRequest<Profile>("/api/v1/me"),
  ]);
  const roles = u.roles.map((r) => r.toLowerCase());
  const role: Role = roles.includes("admin")
    ? "admin"
    : roles.includes("agent")
      ? "agent"
      : roles.some((r) => ["landlord", "seller"].includes(r))
        ? "landlord"
        : "customer";
  const permissions = new Set(FALLBACK_RBAC.role_permissions[role]);
  if (roles.some((r) => ["tenant", "buyer"].includes(r)))
    permissions.add("inspections.book");
  if (roles.some((r) => ["landlord", "seller", "agent"].includes(r))) {
    permissions.add("dashboard.uploader");
    permissions.add("inspections.manage");
  }
  return {
    id: u.id,
    name: p.displayName,
    email: u.email,
    phone: u.phone ?? undefined,
    role,
    is_verified_partner: false,
    bio: "",
    is_active: !u.suspended,
    created_at: "",
    permissions: [...permissions],
    home_route: FALLBACK_RBAC.role_home_routes[role],
  };
}
async function login(email: string, password: string): Promise<AuthResponse> {
  const session = await apiRequest<Session>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier: email, password }),
  });
  saveSession(session);
  try {
    return { token: session.accessToken, user: await me() };
  } catch (error) {
    saveSession(null);
    throw error;
  }
}
export const authApi = {
  getRbac: async () => FALLBACK_RBAC,
  login,
  me,
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    await apiRequest<User>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({
        email: payload.email,
        password: payload.password,
        displayName: payload.name,
        phone: payload.phone || null,
        roles:
          payload.role === "customer"
            ? ["Tenant", "Buyer"]
            : [payload.role === "agent" ? "Agent" : "Landlord"],
      }),
    });
    return login(payload.email, payload.password);
  },
  updateMe: async (payload: {
    name?: string;
    phone?: string;
    bio?: string;
    agency_name?: string;
    avatar_url?: string;
  }) => {
    const p = await apiRequest<Profile>("/api/v1/me");
    await apiRequest<Profile>("/api/v1/me", {
      method: "PATCH",
      body: JSON.stringify({
        ...p,
        displayName: payload.name ?? p.displayName,
        contactPhone: payload.phone ?? p.contactPhone,
      }),
    });
    return me();
  },
  changePassword: async (_payload: {
    current_password: string;
    new_password: string;
  }): Promise<void> => {
    throw new Error("Use password recovery to reset your password.");
  },
  logout: async () => {
    const session = getSession();
    saveSession(null);
    if (session)
      await apiRequest<void>("/api/v1/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
  },
};
