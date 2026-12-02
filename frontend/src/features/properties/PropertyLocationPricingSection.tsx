import { Combobox, FeeBreakdownCard, GlassBentoCard, type ComboboxOption } from "../../components/ui";
import type { PropertyPayload, RentPeriod } from "../../types";
import { PropertyLocationPicker } from "./PropertyLocationPicker";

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
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <GlassBentoCard title="2. Nigerian Location">
        <PropertyLocationPicker form={form} onUpdate={onUpdate} />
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
                value={form.price_ngn === 0 ? "" : form.price_ngn}
                placeholder="e.g. 45000000"
                onChange={(e) =>
                  onUpdate({
                    price_ngn: e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-faint"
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
                value={form.agency_fee_ngn === 0 ? "" : form.agency_fee_ngn}
                placeholder="0 (Optional)"
                onChange={(e) =>
                  onUpdate({
                    agency_fee_ngn:
                      e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm placeholder:text-ink-faint"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Legal Fee (₦)</span>
              <input
                type="number"
                min={0}
                value={form.legal_fee_ngn === 0 ? "" : form.legal_fee_ngn}
                placeholder="0 (Optional)"
                onChange={(e) =>
                  onUpdate({
                    legal_fee_ngn:
                      e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm placeholder:text-ink-faint"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Caution Deposit (₦)</span>
              <input
                type="number"
                min={0}
                value={form.caution_fee_ngn === 0 ? "" : form.caution_fee_ngn}
                placeholder="0 (Optional)"
                onChange={(e) =>
                  onUpdate({
                    caution_fee_ngn:
                      e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm placeholder:text-ink-faint"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium uppercase text-ink-muted">Service Charge (₦)</span>
              <input
                type="number"
                min={0}
                value={form.service_charge_ngn === 0 ? "" : form.service_charge_ngn}
                placeholder="0 (Optional)"
                onChange={(e) =>
                  onUpdate({
                    service_charge_ngn:
                      e.target.value === "" ? 0 : Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-xl border border-line bg-white px-3 py-2 font-mono text-sm placeholder:text-ink-faint"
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
