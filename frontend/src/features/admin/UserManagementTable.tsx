import { BadgeCheck } from "lucide-react";
import { Combobox, GlassBentoCard, type ComboboxOption } from "../../components/ui";
import { usersApi } from "../../lib/api";
import type { Role, UserPublic } from "../../types";

const ROLE_OPTIONS: ComboboxOption[] = [
  { value: "admin", label: "Admin" },
  { value: "landlord", label: "Landlord" },
  { value: "agent", label: "Agent" },
  { value: "customer", label: "Customer" },
];

interface UserManagementTableProps {
  users: UserPublic[];
  currentUserId?: string;
  onUpdated: () => void;
}

export function UserManagementTable({
  users,
  currentUserId,
  onUpdated,
}: UserManagementTableProps) {
  async function handleRoleChange(userId: string, role: Role) {
    await usersApi.updateAdmin(userId, { role });
    onUpdated();
  }

  async function toggleVerified(user: UserPublic) {
    await usersApi.updateAdmin(user.id, {
      is_verified_partner: !user.is_verified_partner,
    });
    onUpdated();
  }

  async function toggleActive(user: UserPublic) {
    await usersApi.updateAdmin(user.id, { is_active: !user.is_active });
    onUpdated();
  }

  return (
    <GlassBentoCard title={`Accounts & Partner Verification (${users.length})`} className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-stone/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              <th className="px-5 py-3.5">User</th>
              <th className="px-5 py-3.5">Agency / Firm</th>
              <th className="px-5 py-3.5">RBAC Role</th>
              <th className="px-5 py-3.5">Partner Badge</th>
              <th className="px-5 py-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/60">
                <td className="px-5 py-3.5">
                  <p className="font-medium text-ink">{u.name}</p>
                  <p className="text-xs text-ink-faint">
                    {u.email} · {u.phone}
                  </p>
                </td>
                <td className="px-5 py-3.5 text-xs text-ink-muted">{u.agency_name || "—"}</td>
                <td className="w-44 px-5 py-3.5">
                  <Combobox
                    options={ROLE_OPTIONS}
                    value={u.role}
                    onChange={(v) => v && handleRoleChange(u.id, v as Role)}
                    clearable={false}
                    disabled={u.id === currentUserId}
                  />
                </td>
                <td className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => toggleVerified(u)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                      u.is_verified_partner
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-line bg-white text-ink-muted"
                    }`}
                  >
                    <BadgeCheck size={13} />
                    {u.is_verified_partner ? "Verified Partner" : "Unverified"}
                  </button>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    disabled={u.id === currentUserId}
                    onClick={() => toggleActive(u)}
                    className={`rounded-full px-3 py-1 text-xs font-medium disabled:opacity-40 ${
                      u.is_active
                        ? "bg-stone text-ink hover:bg-red-50 hover:text-danger"
                        : "bg-red-50 text-danger"
                    }`}
                  >
                    {u.is_active ? "Active" : "Suspended"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassBentoCard>
  );
}
