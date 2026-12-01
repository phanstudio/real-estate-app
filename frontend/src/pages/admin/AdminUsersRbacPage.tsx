import { useEffect, useState } from "react";
import { RbacMatrixInspector, UserManagementTable } from "../../features/admin";
import { usersApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import type { UserPublic } from "../../types";

export function AdminUsersRbacPage() {
  const { user, rbac } = useAuth();
  const [users, setUsers] = useState<UserPublic[]>([]);

  function load() {
    usersApi.listAll().then(setUsers).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">
          Users, Partner Badges & RBAC
        </h1>
        <p className="text-sm text-ink-muted">
          Assign roles (`admin`, `landlord`, `agent`, `customer`), verify partner badges, and
          inspect permissions served live from the backend.
        </p>
      </div>

      <UserManagementTable users={users} currentUserId={user?.id} onUpdated={load} />
      <RbacMatrixInspector rbac={rbac} />
    </div>
  );
}
