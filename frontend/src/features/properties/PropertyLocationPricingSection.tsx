import { useMemo } from "react";
import { Combobox, FeeBreakdownCard, GlassBentoCard, type ComboboxOption } from "../../components/ui";
import { useCatalog } from "../../hooks/useCatalog";
import type { PropertyPayload, RentPeriod } from "../../types";

const PERIOD_OPTIONS: ComboboxOption[] = [
  { value: "one_time", label: "One-Time Purchase" },
  { value: "yearly", label: "Per Year (Annual)" },
  { value: "monthly", label: "Per Month" },
  { value: "nightly", label: "Per Night (Shortlet)" },
];

interface PropertyLocationPricingSectionProps {
  form: PropertyPayload;
  onUpdate: (patch: Partial<PropertyPayload>) => void;
}

export function PropertyLocationPricingSection({
  form,
  onUpdate,
}: PropertyLocationPricingSectionProps) {
  const { catalog } = useCatalog();

  const stateOptions = useMemo<ComboboxOption[]>(
    () => catalog.locations.map((s) => ({ value: s.state, label: s.state })),
    [catalog.locations],
  );

  const cityOptions = useMemo<ComboboxOption[]>(() => {
    const st = catalog.locations.find((s) => s.state === form.state);
    return (st?.cities ?? []).map((c) => ({ value: c.city, label: c.city }));
  }, [catalog.locations, form.state]);

  const areaOptions = useMemo<ComboboxOption[]>(() => {
    const st = catalog.locations.find((s) => s.state === form.state);
    const ct = st?.cities.find((c) => c.city === form.city);
    return (ct?.areas ?? []).map((a) => ({ value: a, label: a }));
  }, [catalog.locations, form.state, form.city]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <GlassBentoCard title="2. Nigerian Location">
        <div className="space-y-4">
          <Combobox
            label="State"
            options={stateOptions}
            value={form.state}
            onChange={(v) => onUpdate({ state: v, city: "", area: "" })}
            placeholder="Select Nigerian state..."
          />
          <Combobox
            label="City / Metro"
            options={cityOptions}
            value={form.city}
            onChange={(v) => onUpdate({ city: v, area: "" })}
            placeholder="Select city..."
            disabled={!form.state}
          />
          <Combobox
            label="District / Area"
            options={areaOptions}
            value={form.area}
            onChange={(v) => onUpdate({ area: v })}
            placeholder="Select neighborhood..."
            disabled={!form.city}
          />
          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Street Address
            </span>
            <input
              type="text"
              value={form.address}
              onChange={(e) => onUpdate({ address: e.target.value })}
              placeholder="e.g. 18 Bourdillon Crescent, Old Ikoyi"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>
        </div>
      </GlassBentoCard>

      <GlassBentoCard title="3. Nigerian Pricing & Fee Breakdown (₦)">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Base Price / Rent (₦)
              </span>
              <input
                type="number"
                min={0}
                required
                value={form.price_ngn}
                onChange={(e) => onUpdate({ price_ngn: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink"
              />
            </label>
            <Combobox
              label="Billing Period"
              options={PERIOD_OPTIONS}
              value={form.rent_period}
              onChange={(v) => onUpdate({ rent_period: (v as RentPeriod) || "one_time" })}
              clearable={false}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Agency Fee (₦)</span>
              <input
                type="number"
                min={0}
                value={form.agency_fee_ngn}
                onChange={(e) => onUpdate({ agency_fee_ngn: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Legal Fee (₦)</span>
              <input
                type="number"
                min={0}
                value={form.legal_fee_ngn}
                onChange={(e) => onUpdate({ legal_fee_ngn: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Caution Deposit (₦)</span>
              <input
                type="number"
                min={0}
                value={form.caution_fee_ngn}
                onChange={(e) => onUpdate({ caution_fee_ngn: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Service Charge (₦)</span>
              <input
                type="number"
                min={0}
                value={form.service_charge_ngn}
                onChange={(e) => onUpdate({ service_charge_ngn: Number(e.target.value) || 0 })}
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm"
              />
            </label>
          </div>

          <FeeBreakdownCard
            baseAmount={form.price_ngn}
            agencyFee={form.agency_fee_ngn}
            legalFee={form.legal_fee_ngn}
            cautionFee={form.caution_fee_ngn}
            serviceCharge={form.service_charge_ngn}
          />
        </div>
      </GlassBentoCard>
    </div>
  );
}
