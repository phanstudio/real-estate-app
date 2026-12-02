import { LogOut, Plus, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { NotificationBell } from "./NotificationBell";

export function DashboardTopbar() {
  const { user, hasPermission, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-black/[0.07] bg-white/65 px-4 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-xs font-medium capitalize text-ink">
          {user?.role} workspace
        </span>
        {user?.agency_name && (
          <span className="hidden text-xs text-ink-muted sm:inline">· {user.agency_name}</span>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          to="/properties"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-white"
        >
          <Store size={13} /> Marketplace
        </Link>
        <NotificationBell />
        {hasPermission("properties.create_draft") && (
          <Link
            to="/studio/properties/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-hover"
          >
            <Plus size={14} /> Add Draft
          </Link>
        )}
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center rounded-full border border-black/10 bg-white/80 p-2 text-ink-muted hover:text-danger lg:hidden"
          aria-label="Sign out"
        >
          <LogOut size={14} />
        </button>
      </div>
    </header>
  );
}
