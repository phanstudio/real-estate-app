import { useMemo } from "react";
import { Combobox, GlassBentoCard, type ComboboxOption } from "../../components/ui";
import { useCatalog } from "../../hooks/useCatalog";
import type { ListingType, PropertyPayload } from "../../types";

interface PropertyBasicsSectionProps {
  form: PropertyPayload;
  onUpdate: (patch: Partial<PropertyPayload>) => void;
}

export function PropertyBasicsSection({ form, onUpdate }: PropertyBasicsSectionProps) {
  const { catalog } = useCatalog();

  const listingOptions = useMemo<ComboboxOption[]>(
    () =>
      catalog.listing_types.map((t) => ({
        value: t.value,
        label: t.label,
        subtitle: t.description,
      })),
    [catalog.listing_types],
  );

  const propertyTypeOptions = useMemo<ComboboxOption[]>(
    () => catalog.property_types.map((p) => ({ value: p.value, label: p.label })),
    [catalog.property_types],
  );

  return (
    <GlassBentoCard title="1. Listing Essentials">
      <div className="space-y-4">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Property Headline
          </span>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            placeholder="e.g. The Cantilever Glass Villa, Old Ikoyi"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Combobox
            label="Category"
            options={listingOptions}
            value={form.listing_type}
            onChange={(v) => {
              const next = (v as ListingType) || "buy";
              onUpdate({
                listing_type: next,
                rent_period: next === "rent" || next === "commercial" ? "yearly" : next === "shortlet" ? "nightly" : "one_time",
              });
            }}
            clearable={false}
          />
          <Combobox
            label="Property Type"
            options={propertyTypeOptions}
            value={form.property_type}
            onChange={(v) => onUpdate({ property_type: v || "duplex" })}
            clearable={false}
          />
        </div>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            One-Line Architectural Summary
          </span>
          <input
            type="text"
            value={form.summary}
            onChange={(e) => onUpdate({ summary: e.target.value })}
            placeholder="Five-bedroom residence with private pool and jetty access."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Full Description
          </span>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Describe finishes, neighborhood access, power setup, and unique highlights..."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </label>
      </div>
    </GlassBentoCard>
  );
}
