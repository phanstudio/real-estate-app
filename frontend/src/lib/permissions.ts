import type { Permission, Role } from "../types";

// ─────────────────────────────────────────────
// Role → Permission matrix
// Each entry is the set of permissions granted to that role.
// ─────────────────────────────────────────────

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [
    "dashboard.view",
  ],

  admin: [
    "dashboard.view",

  ],

  manager: [
    "dashboard.view",

  ],

  employee: [
    "dashboard.view",

  ],
};

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

export function getPermissions(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(
  role: Role,
  permissions: Permission[],
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export function hasAllPermissions(
  role: Role,
  permissions: Permission[],
): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

// ─────────────────────────────────────────────
// Default landing route per role after login
// ─────────────────────────────────────────────

export const ROLE_HOME_ROUTES: Record<Role, string> = {
  super_admin: "/",
  admin: "/",
  manager: "/projects",
  employee: "/tasks",
};
