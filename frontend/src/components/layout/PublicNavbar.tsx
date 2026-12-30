import { Link } from "react-router-dom";
import { JajaRentBrand } from "../ui";
import { useAuth } from "../../lib/auth-context";
import { NotificationBell } from "./NotificationBell";
export function PublicNavbar() {
  const { user, homeRoute } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-line/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link to="/">
          <JajaRentBrand size={36} />
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-4 text-sm font-medium"
        >
          <Link to="/properties?listing_type=buy">Buy</Link>
          <Link to="/properties?listing_type=rent">Rent</Link>
          <Link className="hidden sm:block" to="/about">
            About
          </Link>
          {user && <NotificationBell />}
          <Link
            className="rounded-full border border-line px-4 py-2"
            to={user ? homeRoute : "/login"}
          >
            {user ? "My account" : "Sign in"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
