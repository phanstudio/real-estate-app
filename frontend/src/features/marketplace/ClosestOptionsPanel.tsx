import { useState } from "react";
import { ArrowLeft, Bell, CheckCircle2, Clock, Compass, SlidersHorizontal, TrendingUp } from "lucide-react";
import { formatNaira } from "../../lib/format";
import type { ClosestOptionsBundle, PropertyFilters } from "../../types";
import { PropertyCard } from "./PropertyCard";

interface ClosestOptionsPanelProps {
  filters: PropertyFilters;
  bundle: ClosestOptionsBundle;
  onSetAlert: () => Promise<void>;
  onApplyFilterRelax: (field: string) => void;
  onRestoreOriginalSearch: () => void;
  onToggleSave?: (propertyId: string, currentlySaved: boolean) => void;
}

export function ClosestOptionsPanel({
  filters,
  bundle,
  onSetAlert,
  onApplyFilterRelax,
  onRestoreOriginalSearch,
  onToggleSave,
}: ClosestOptionsPanelProps) {
  const [alertSaved, setAlertSaved] = useState(false);
  const [savingAlert, setSavingAlert] = useState(false);

  async function handleAlertClick() {
    setSavingAlert(true);
    try {
      await onSetAlert();
      setAlertSaved(true);
    } finally {
      setSavingAlert(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header banner: Never a dead end */}
      <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              No exact match - closest options shown together
            </span>
            <h2 className="mt-2 font-display text-xl font-semibold text-ink">
              We couldn&apos;t find an exact match, so here are your closest options
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Your original filters are preserved. Explore nearby options below or watch this exact search.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRestoreOriginalSearch}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-medium text-ink hover:bg-stone"
            >
              <ArrowLeft size={13} /> Edit Original Search
            </button>
            <button
              type="button"
              disabled={savingAlert || alertSaved}
              onClick={handleAlertClick}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-70"
            >
              {alertSaved ? (
                <>
                  <CheckCircle2 size={13} /> Alert Confirmed
                </>
              ) : (
                <>
                  <Bell size={13} /> {savingAlert ? "Setting alert..." : "Set an Alert for This Search"}
                </>
              )}
            </button>
          </div>
        </div>
        {alertSaved && (
          <p className="mt-3 text-xs font-medium text-emerald-800">
            Alert confirmed - we&apos;ll notify you the moment a matching listing appears.
          </p>
        )}
      </div>

      {/* 4. Typical prices here (Price reality check) */}
      {bundle.typical_prices && (
        <div className="surface-card rounded-3xl bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <TrendingUp size={15} className="text-ink-muted" />
              <span>Typical Prices in {bundle.typical_prices.area}</span>
            </div>
            <span className="rounded-full bg-stone px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-ink-muted">
              {bundle.typical_prices.sample_count} active{" "}
              {bundle.typical_prices.listing_type ? `${bundle.typical_prices.listing_type} ` : ""}
              listings
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Market range across published inventory to help calibrate your budget for this district.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-stone/70 p-4">
              <span className="text-xs text-ink-muted">Entry Price</span>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink">
                {formatNaira(bundle.typical_prices.min_price_ngn)}
              </p>
            </div>
            <div className="rounded-2xl border border-ink/15 bg-stone p-4">
              <span className="text-xs font-medium text-ink">Typical (Median)</span>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-ink">
                {formatNaira(bundle.typical_prices.median_price_ngn)}
              </p>
            </div>
            <div className="rounded-2xl bg-stone/70 p-4">
              <span className="text-xs text-ink-muted">Upper Range</span>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink">
                {formatNaira(bundle.typical_prices.max_price_ngn)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 1. Same area, higher price */}
      {bundle.higher_price.length > 0 && (
        <section className="space-y-3">
          <div>
            <h3 className="text-base font-semibold text-ink">
              Same area, slightly over budget
            </h3>
            <p className="text-xs text-ink-muted">
              Exact price gap above your {filters.max_price ? formatNaira(filters.max_price) : "budget"} is clearly labelled.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {bundle.higher_price.map((opt) => (
              <div key={opt.property.id} className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-900">
                  +{formatNaira(opt.price_gap_ngn)} ({opt.price_gap_pct}% over budget)
                </div>
                <PropertyCard property={opt.property} onToggleSave={onToggleSave} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. Nearby areas, in budget */}
      {bundle.nearby_areas.length > 0 && (
        <section className="space-y-3">
          <div>
            <h3 className="flex items-center gap-1.5 text-base font-semibold text-ink">
              <Compass size={16} /> Nearby areas, in budget
            </h3>
            <p className="text-xs text-ink-muted">
              Next-door neighbourhoods with estimated travel time from your chosen area.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {bundle.nearby_areas.map((opt) => (
              <div key={opt.property.id} className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-900">
                  <Clock size={12} /> ~{opt.travel_time_mins} min ({opt.distance_km} km) from {opt.from_area}
                </div>
                <PropertyCard property={opt.property} onToggleSave={onToggleSave} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Relax one filter */}
      {bundle.relaxed_filter && bundle.relaxed_filter.items.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-base font-semibold text-ink">
                <SlidersHorizontal size={15} /> Relax one filter
              </h3>
              <p className="text-xs font-medium text-emerald-800">
                {bundle.relaxed_filter.relaxed_label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onApplyFilterRelax(bundle.relaxed_filter!.relaxed_field)}
              className="rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-stone"
            >
              Apply this relaxed filter
            </button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {bundle.relaxed_filter.items.map((prop) => (
              <PropertyCard key={prop.id} property={prop} onToggleSave={onToggleSave} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
