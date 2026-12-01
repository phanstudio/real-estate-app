import { useMemo } from "react";
import { RotateCcw, Search } from "lucide-react";
import { useCatalog } from "../../hooks/useCatalog";
import { cn } from "../../lib/format";
import type { PropertyFilters } from "../../types";
import { Combobox, RoomStepper, type ComboboxOption } from "../../components/ui";

interface ListingsFilterPanelProps {
  filters: PropertyFilters;
  onChange: (next: PropertyFilters) => void;
  onReset: () => void;
}

const SORT_OPTIONS: ComboboxOption[] = [
  { value: "newest", label: "Newest Published" },
  { value: "price_asc", label: "Price: Low to High (₦)" },
  { value: "price_desc", label: "Price: High to Low (₦)" },
  { value: "popular", label: "Most Viewed" },
];

export function ListingsFilterPanel({ filters, onChange, onReset }: ListingsFilterPanelProps) {
  const { catalog } = useCatalog();

  const stateOptions = useMemo<ComboboxOption[]>(
    () => catalog.locations.map((s) => ({ value: s.state, label: s.state })),
    [catalog.locations],
  );

  const cityOptions = useMemo<ComboboxOption[]>(() => {
    const selectedState = catalog.locations.find((s) => s.state === filters.state);
    const source = selectedState ? [selectedState] : catalog.locations;
    return source.flatMap((s) =>
      s.cities.map((c) => ({ value: c.city, label: c.city, subtitle: s.state })),
    );
  }, [catalog.locations, filters.state]);

  const areaOptions = useMemo<ComboboxOption[]>(() => {
    const areas: ComboboxOption[] = [];
    for (const s of catalog.locations) {
      if (filters.state && s.state !== filters.state) continue;
      for (const c of s.cities) {
        if (filters.city && c.city !== filters.city) continue;
        for (const area of c.areas) {
          areas.push({ value: area, label: area, subtitle: `${c.city} · ${s.state}` });
        }
      }
    }
    return areas;
  }, [catalog.locations, filters.state, filters.city]);

  const categoryOptions = useMemo<ComboboxOption[]>(
    () => catalog.listing_types.map((c) => ({ value: c.value, label: c.label, subtitle: c.description })),
    [catalog.listing_types],
  );

  const propertyTypeOptions = useMemo<ComboboxOption[]>(
    () => catalog.property_types.map((p) => ({ value: p.value, label: p.label })),
    [catalog.property_types],
  );

  const furnishingOptions = useMemo<ComboboxOption[]>(
    () => catalog.furnishing_options.map((f) => ({ value: f.value, label: f.label })),
    [catalog.furnishing_options],
  );

  return (
    <aside className="glass-bento space-y-5 rounded-3xl p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Filter Listings</h2>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>

      <div className="relative">
        <Search size={14} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-faint" />
        <input
          type="text"
          value={filters.q ?? ""}
          onChange={(e) => onChange({ ...filters, q: e.target.value })}
          placeholder="Search street, estate, keyword..."
          className="w-full rounded-xl border border-line bg-white py-2.5 pr-3 pl-9 text-sm text-ink placeholder:text-ink-faint"
        />
      </div>

      <Combobox
        label="Category"
        options={categoryOptions}
        value={filters.listing_type ?? ""}
        onChange={(v) => onChange({ ...filters, listing_type: v || undefined })}
        placeholder="All categories"
      />

      <div>
        <span className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Property Type
        </span>
        <Combobox
          options={propertyTypeOptions}
          value={filters.property_type ?? ""}
          onChange={(v) => onChange({ ...filters, property_type: v || undefined })}
          placeholder="All property types"
        />
      </div>

      <Combobox
        label="State"
        options={stateOptions}
        value={filters.state ?? ""}
        onChange={(v) =>
          onChange({ ...filters, state: v || undefined, city: undefined, area: undefined })
        }
        placeholder="All Nigerian states"
      />

      <Combobox
        label="City"
        options={cityOptions}
        value={filters.city ?? ""}
        onChange={(v) => onChange({ ...filters, city: v || undefined, area: undefined })}
        placeholder="All cities"
      />

      <Combobox
        label="District / Area"
        options={areaOptions}
        value={filters.area ?? ""}
        onChange={(v) => onChange({ ...filters, area: v || undefined })}
        placeholder="Ikoyi, Maitama, Lekki..."
      />

      <RoomStepper
        label="Minimum Bedrooms"
        value={filters.bedrooms ?? 0}
        onChange={(val) => onChange({ ...filters, bedrooms: val || undefined })}
      />

      <Combobox
        label="Furnishing"
        options={furnishingOptions}
        value={filters.furnishing ?? ""}
        onChange={(v) => onChange({ ...filters, furnishing: v || undefined })}
        placeholder="Any furnishing"
      />

      <Combobox
        label="Sort By"
        options={SORT_OPTIONS}
        value={filters.sort ?? "newest"}
        onChange={(v) => onChange({ ...filters, sort: v || "newest" })}
        clearable={false}
      />

      <button
        type="button"
        onClick={() =>
          onChange({ ...filters, title_verified: filters.title_verified ? undefined : true })
        }
        className={cn(
          "flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition-colors",
          filters.title_verified
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : "border-line bg-white text-ink-muted hover:text-ink",
        )}
      >
        <span>Admin-Verified Title Only</span>
        <span>{filters.title_verified ? "ON" : "OFF"}</span>
      </button>
    </aside>
  );
}
