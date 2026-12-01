import { ArrowUpRight, Building2, LogIn, MessageSquare } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../lib/auth-context";
import { cn } from "../../lib/format";
import { NotificationBell } from "./NotificationBell";

const NAV_ITEMS = [
  { label: "Buy", to: "/properties?listing_type=buy" },
  { label: "Rent", to: "/properties?listing_type=rent" },
  { label: "Shortlet", to: "/properties?listing_type=shortlet" },
  { label: "Land", to: "/properties?listing_type=land" },
  { label: "Off-Plan", to: "/properties?listing_type=off_plan" },
  { label: "Commercial", to: "/properties?listing_type=commercial" },
];

export function PublicNavbar() {
  const { user, homeRoute } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white">
            <Building2 size={18} />
          </span>
          <div className="leading-none">
            <span className="font-display text-sm font-bold tracking-tight text-ink">
              URBANOVA
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-ink-faint">
              Estates Nigeria
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-3.5 py-1.5 text-sm transition-colors",
                  isActive
                    ? "bg-stone font-medium text-ink"
                    : "text-ink-muted hover:bg-stone/70 hover:text-ink",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <NotificationBell />
              <Link
                to="/messages"
                className="hidden items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-xs font-medium text-ink hover:bg-stone sm:inline-flex"
              >
                <MessageSquare size={14} /> Messages
              </Link>
              <Link
                to={homeRoute}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
              >
                <span>Dashboard</span>
                <ArrowUpRight size={14} />
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-xs font-medium text-ink hover:bg-stone"
              >
                <LogIn size={13} /> Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:opacity-90"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
