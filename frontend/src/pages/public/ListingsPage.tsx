import { useCallback, useEffect, useRef, useState } from "react";
import { Building2, LayoutGrid, Map as MapIcon, RefreshCw, WifiOff } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { EmptyState } from "../../components/ui";
import {
  ClosestOptionsPanel,
  ListingsFilterPanel,
  PropertyCard,
  PropertyMapView,
} from "../../features/marketplace";
import { propertiesApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { cachePropertiesSnapshot, readListingsCache } from "../../lib/listings-cache";
import { cn } from "../../lib/format";
import { consumePendingAction, setPendingAction } from "../../lib/pending-action";
import type { Property, PropertyFilters, PropertySearchResponse } from "../../types";

export function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const filterPanelRef = useRef<HTMLDivElement | null>(null);

  const [response, setResponse] = useState<PropertySearchResponse | null>(null);
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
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

  function handleRestoreOriginalSearch() {
    filterPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {offlineBanner && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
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
        <div className="mb-6 flex items-center justify-between gap-2 rounded-2xl border border-line bg-stone px-4 py-2.5 text-xs text-ink">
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

      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Verified Properties</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Showing {items.length} published listings across Nigeria.
          </p>
        </div>

        <div className="inline-flex self-start rounded-full border border-line bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "list" ? "bg-ink text-white" : "text-ink-muted hover:text-ink",
            )}
          >
            <LayoutGrid size={13} /> List
          </button>
          <button
            type="button"
            onClick={() => {
              setViewNotice("");
              setViewMode("map");
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
              viewMode === "map" ? "bg-ink text-white" : "text-ink-muted hover:text-ink",
            )}
          >
            <MapIcon size={13} /> Map
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div ref={filterPanelRef} className="lg:col-span-4 xl:col-span-3">
          <ListingsFilterPanel
            filters={filters}
            onChange={updateFilters}
            onReset={() => setSearchParams({})}
            priceSwapped={response?.price_swapped ?? false}
            areaNotFound={response?.area_not_found ?? false}
            areaSuggestions={response?.area_suggestions ?? []}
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
            response?.closest_options ? (
              <ClosestOptionsPanel
                filters={filters}
                bundle={response.closest_options}
                onSetAlert={handleSetAlert}
                onApplyFilterRelax={handleApplyRelaxedFilter}
                onRestoreOriginalSearch={handleRestoreOriginalSearch}
                onToggleSave={handleToggleSave}
              />
            ) : (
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
            )
          ) : viewMode === "map" ? (
            <PropertyMapView
              properties={items}
              onFallbackToList={(reason) => {
                setViewNotice(reason);
                setViewMode("list");
              }}
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((prop) => (
                <PropertyCard
                  key={prop.id}
                  property={prop}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
