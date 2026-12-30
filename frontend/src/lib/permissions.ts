import type { RbacConfig, Role, UserPublic } from "../types";

export const FALLBACK_RBAC: RbacConfig = {
  roles: [
    {
      key: "admin",
      label: "Admin",
      description: "Platform governance & Buyer Ledger",
    },
    {
      key: "landlord",
      label: "Landlord",
      description: "Property owner & uploader",
    },
    { key: "agent", label: "Agent", description: "Licensed property broker" },
    { key: "customer", label: "Customer", description: "Buyer or tenant" },
  ],
  permissions_catalog: [],
  role_permissions: {
    admin: [
      "marketplace.browse",
      "dashboard.admin",
      "properties.review",
      "chat.access",
    ],
    landlord: [
      "marketplace.browse",
      "dashboard.uploader",
      "inspections.manage",
      "chat.access",
    ],
    agent: [
      "marketplace.browse",
      "dashboard.uploader",
      "inspections.manage",
      "chat.access",
    ],
    customer: [
      "marketplace.browse",
      "dashboard.customer",
      "inspections.book",
      "chat.access",
    ],
  },
  role_home_routes: {
    admin: "/admin",
    landlord: "/studio",
    agent: "/studio",
    customer: "/account",
  },
};

export function hasUserPermission(
  user: UserPublic | null,
  rbac: RbacConfig,
  permission: string,
): boolean {
  if (!user) return false;
  if (user.permissions && user.permissions.length > 0) {
    return user.permissions.includes(permission);
  }
  return rbac.role_permissions[user.role]?.includes(permission) ?? false;
}

export function getHomeRouteForRole(
  role: Role | string,
  rbac: RbacConfig,
): string {
  return rbac.role_home_routes[role] ?? "/";
}
