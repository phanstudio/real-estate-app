import { Building2 } from "lucide-react";
import { Link } from "react-router-dom";

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-stone">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-white">
              <Building2 size={16} />
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-ink">
              URBANOVA ESTATES
            </span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            Architectural Nigerian real estate marketplace built around verified land titles,
            transparent ₦ fee breakdowns, and admin-reviewed property listings.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">Marketplace</h4>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>
              <Link to="/properties?listing_type=buy" className="hover:text-ink">
                Properties for Sale
              </Link>
            </li>
            <li>
              <Link to="/properties?listing_type=rent" className="hover:text-ink">
                Annual Rentals
              </Link>
            </li>
            <li>
              <Link to="/properties?listing_type=shortlet" className="hover:text-ink">
                Serviced Shortlets
              </Link>
            </li>
            <li>
              <Link to="/properties?listing_type=off_plan" className="hover:text-ink">
                Off-Plan Developments
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-ink">Portals</h4>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            <li>
              <Link to="/register" className="hover:text-ink">
                Register as Agent / Landlord
              </Link>
            </li>
            <li>
              <Link to="/studio" className="hover:text-ink">
                Uploader Studio
              </Link>
            </li>
            <li>
              <Link to="/admin" className="hover:text-ink">
                Admin Governance Console
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-4 py-4 text-center text-xs text-ink-faint">
        © {new Date().getFullYear()} Urbanova Estates Nigeria. Verified C of O & Governor&apos;s
        Consent listings only.
      </div>
    </footer>
  );
}
