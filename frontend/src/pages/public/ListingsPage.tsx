import { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { EmptyState } from "../../components/ui";
import { ListingsFilterPanel, PropertyCard } from "../../features/marketplace";
import { propertiesApi } from "../../lib/api";
import type { Property, PropertyFilters } from "../../types";

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const filters: PropertyFilters = {
    listing_type: searchParams.get("listing_type") || undefined,
    property_type: searchParams.get("property_type") || undefined,
    state: searchParams.get("state") || undefined,
    city: searchParams.get("city") || undefined,
    area: searchParams.get("area") || undefined,
    bedrooms: searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined,
    max_price: searchParams.get("max_price") ? Number(searchParams.get("max_price")) : undefined,
    furnishing: searchParams.get("furnishing") || undefined,
    title_verified: searchParams.get("title_verified") === "true" ? true : undefined,
    q: searchParams.get("q") || undefined,
    sort: searchParams.get("sort") || "newest",
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    propertiesApi
      .listPublic(filters)
      .then((rows) => {
        if (active) setItems(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  function updateFilters(next: PropertyFilters) {
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
    });
    setSearchParams(sp);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Verified Properties</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Showing {items.length} published listings across Nigeria.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 xl:col-span-3">
          <ListingsFilterPanel
            filters={filters}
            onChange={updateFilters}
            onReset={() => setSearchParams({})}
          />
        </div>

        <div className="lg:col-span-8 xl:col-span-9">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-3xl bg-stone" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Building2 size={22} />}
              title="No matching published properties"
              description="Try clearing a district or bedroom filter to explore more verified listings."
              action={
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="rounded-full bg-ink px-5 py-2 text-xs font-medium text-white"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
