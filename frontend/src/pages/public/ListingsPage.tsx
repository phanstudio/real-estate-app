import { useCallback, useEffect, useState } from "react";
import { Building2, RefreshCw, WifiOff } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { EmptyState } from "../../components/ui";
import {
  ClosestOptionsPanel,
  FiltersModal,
  ListingsTopBar,
  PropertyCard,
  PropertyMapView,
} from "../../features/marketplace";
import { propertiesApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { cachePropertiesSnapshot, readListingsCache } from "../../lib/listings-cache";
import { consumePendingAction, setPendingAction } from "../../lib/pending-action";
import { recordSearchClue } from "../../lib/search-clues";
import type { Property, PropertyFilters, PropertySearchResponse } from "../../types";

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [response, setResponse] = useState<PropertySearchResponse | null>(null);
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [viewNotice, setViewNotice] = useState("");
  const [offlineBanner, setOfflineBanner] = useState(false);

  const filters: PropertyFilters = {
    listing_type: searchParams.get("listing_type") || undefined,
    property_type: searchParams.get("property_type") || undefined,
    state: searchParams.get("state") || undefined,
    city: searchParams.get("city") || undefined,
    area: searchParams.get("area") || undefined,
    bedrooms: searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined,
    min_price: searchParams.get("min_price") ? Number(searchParams.get("min_price")) : undefined,
    max_price: searchParams.get("max_price") ? Number(searchParams.get("max_price")) : undefined,
    furnishing: searchParams.get("furnishing") || undefined,
    title_verified: searchParams.get("title_verified") === "true" ? true : undefined,
    q: searchParams.get("q") || undefined,
    sort: searchParams.get("sort") || "newest",
    lat: searchParams.get("lat") ? Number(searchParams.get("lat")) : undefined,
    lng: searchParams.get("lng") ? Number(searchParams.get("lng")) : undefined,
    radius_km: searchParams.get("radius_km") ? Number(searchParams.get("radius_km")) : undefined,
    place_label: searchParams.get("place_label") || undefined,
    ne_lat: searchParams.get("ne_lat") ? Number(searchParams.get("ne_lat")) : undefined,
    ne_lng: searchParams.get("ne_lng") ? Number(searchParams.get("ne_lng")) : undefined,
    sw_lat: searchParams.get("sw_lat") ? Number(searchParams.get("sw_lat")) : undefined,
    sw_lng: searchParams.get("sw_lng") ? Number(searchParams.get("sw_lng")) : undefined,
  };

  const queryKey = searchParams.toString() || "all";

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await propertiesApi.searchPublic(filters);
      setResponse(res);
      setItems(res.items);
      setOfflineBanner(false);
      if (res.items.length > 0) {
        cachePropertiesSnapshot(queryKey, res.items);
      }
      if (filters.area || filters.state) {
        recordSearchClue({
          area: filters.area,
          state: filters.state,
          listing_type: filters.listing_type,
        });
      }
    } catch {
      const cached = readListingsCache<Property[]>(queryKey);
      if (cached?.data) {
        setItems(cached.data);
      }
      setOfflineBanner(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  // Resume pending save / alert action after sign-in
  useEffect(() => {
    if (!user) return;
    const action = consumePendingAction();
    if (!action) return;
    if (action.type === "create_alert") {
      propertiesApi
        .createAlert({ filters: (action.payload?.filters as Record<string, unknown>) ?? {} })
        .then(() => setViewNotice("Signed in — your search alert is confirmed!"))
        .catch(() => {});
    } else if (action.type === "save_property" && typeof action.payload?.propertyId === "string") {
      const pid = action.payload.propertyId;
      propertiesApi
        .saveProperty(pid)
        .then(() => {
          setItems((prev) => prev.map((p) => (p.id === pid ? { ...p, is_saved: true } : p)));
          setViewNotice("Signed in — listing saved to your Customer Portal!");
        })
        .catch(() => {});
    }
  }, [user]);

  function updateFilters(next: PropertyFilters) {
    const sp = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
    });
    setSearchParams(sp);
  }

  async function handleToggleSave(propertyId: string, currentlySaved: boolean) {
    if (!user) {
      const returnTo = `/properties${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      setPendingAction({
        type: "save_property",
        returnTo,
        payload: { propertyId },
      });
      navigate("/login", { state: { from: returnTo } });
      return;
    }
    if (currentlySaved) {
      await propertiesApi.unsaveProperty(propertyId);
    } else {
      await propertiesApi.saveProperty(propertyId);
    }
    setItems((prev) =>
      prev.map((p) => (p.id === propertyId ? { ...p, is_saved: !currentlySaved } : p)),
    );
  }

  async function handleSetAlert() {
    if (!user) {
      const returnTo = `/properties${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      setPendingAction({
        type: "create_alert",
        returnTo,
        payload: { filters },
      });
      navigate("/login", { state: { from: returnTo } });
      return;
    }
    await propertiesApi.createAlert({
      filters: filters as Record<string, unknown>,
    });
  }

  function handleApplyRelaxedFilter(field: string) {
    const next = { ...filters };
    if (field === "bedrooms") next.bedrooms = undefined;
    if (field === "property_type") next.property_type = undefined;
    if (field === "listing_type") next.listing_type = undefined;
    updateFilters(next);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {offlineBanner && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span className="flex items-center gap-2 font-medium">
            <WifiOff size={14} /> Offline or slow connection — showing cached listings. Your filters are preserved.
          </span>
          <button
            type="button"
            onClick={() => void loadListings()}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3 py-1 text-[11px] font-medium text-white"
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {viewNotice && (
        <div className="mb-5 flex items-center justify-between gap-2 rounded-2xl border border-line bg-stone px-4 py-2.5 text-xs text-ink">
          <span>{viewNotice}</span>
          <button
            type="button"
            onClick={() => setViewNotice("")}
            className="text-[11px] font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <ListingsTopBar
        filters={filters}
        onChange={updateFilters}
        onReset={() => setSearchParams({})}
        onOpenFilters={() => setFiltersOpen(true)}
        viewMode={viewMode}
        onChangeViewMode={(mode) => {
          setViewNotice("");
          setViewMode(mode);
        }}
        priceSwapped={response?.price_swapped ?? false}
        areaNotFound={response?.area_not_found ?? false}
        areaSuggestions={response?.area_suggestions ?? []}
      />

      <div className="mt-5 mb-5 flex items-center justify-between">
        <p className="text-xs font-medium text-ink-muted">
          {loading
            ? "Searching available properties..."
            : `${items.length} ${items.length === 1 ? "property" : "properties"} available`}
          {filters.area ? ` in ${filters.area}` : filters.state ? ` in ${filters.state}` : ""}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-3xl bg-stone" />
          ))}
        </div>
      ) : items.length === 0 ? (
        response?.closest_options ? (
          <ClosestOptionsPanel
            filters={filters}
            bundle={response.closest_options}
            onSetAlert={handleSetAlert}
            onApplyFilterRelax={handleApplyRelaxedFilter}
            onRestoreOriginalSearch={() => setFiltersOpen(true)}
            onToggleSave={handleToggleSave}
          />
        ) : (
          <EmptyState
            icon={<Building2 size={22} />}
            title="No matching properties"
            description="Try clearing a district or bedroom filter to explore more listings."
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
        )
      ) : viewMode === "map" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {items.map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
          <div className="self-start lg:sticky lg:top-24 lg:col-span-5">
            <PropertyMapView
              properties={items}
              onFallbackToList={(reason) => {
                setViewNotice(reason);
                setViewMode("list");
              }}
              onSearchBounds={(bounds) => {
                updateFilters({
                  ...filters,
                  state: undefined,
                  city: undefined,
                  area: undefined,
                  lat: undefined,
                  lng: undefined,
                  radius_km: undefined,
                  place_label: undefined,
                  ...bounds,
                });
              }}
            />
          </div>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}

      <FiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onApply={updateFilters}
        onResetAll={() => setSearchParams({})}
      />
    </div>
  );
}
