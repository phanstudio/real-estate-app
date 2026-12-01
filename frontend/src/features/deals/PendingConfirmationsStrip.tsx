import { useState } from "react";
import { CheckCircle2, Clock } from "lucide-react";
import { Combobox, GlassBentoCard, StatusPill, type ComboboxOption } from "../../components/ui";
import { transactionsApi } from "../../lib/api";
import { formatNaira } from "../../lib/format";
import type { Offer, PaymentMethod } from "../../types";

const PAYMENT_OPTIONS: ComboboxOption[] = [
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "escrow", label: "Escrow" },
  { value: "cheque", label: "Certified Cheque" },
  { value: "cash_receipt", label: "Cash Receipt" },
];

interface PendingConfirmationsStripProps {
  offers: Offer[];
  onConfirmed: () => void;
}

export function PendingConfirmationsStrip({
  offers,
  onConfirmed,
}: PendingConfirmationsStripProps) {
  const [methods, setMethods] = useState<Record<string, PaymentMethod>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (offers.length === 0) return null;

  async function handleConfirm(offer: Offer) {
    setBusyId(offer.id);
    try {
      await transactionsApi.confirmOffer(offer.id, {
        payment_method: methods[offer.id] ?? "bank_transfer",
        payment_reference: offer.payment_reference_note || "ADMIN-VERIFIED",
        notes: offer.message,
      });
      onConfirmed();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <GlassBentoCard
      title={`Pending Admin Deal Confirmations (${offers.length})`}
      icon={<Clock size={15} className="text-amber-600" />}
    >
      <div className="grid gap-3 md:grid-cols-2">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink">
                  {offer.property?.title ?? offer.property_id}
                </p>
                <p className="text-xs text-ink-muted">
                  Buyer: <strong className="text-ink">{offer.customer?.name}</strong> (
                  {offer.customer?.email})
                </p>
                <p className="mt-1 font-mono text-xs text-ink-muted">
                  Ref: {offer.payment_reference_note || "No ref provided"} ·{" "}
                  <strong className="text-ink">{formatNaira(offer.offered_amount_ngn)}</strong>
                </p>
              </div>
              <StatusPill status={offer.status} />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="w-44">
                <Combobox
                  options={PAYMENT_OPTIONS}
                  value={methods[offer.id] ?? "bank_transfer"}
                  onChange={(v) =>
                    setMethods((prev) => ({
                      ...prev,
                      [offer.id]: (v as PaymentMethod) || "bank_transfer",
                    }))
                  }
                  clearable={false}
                />
              </div>
              <button
                type="button"
                disabled={busyId === offer.id}
                onClick={() => handleConfirm(offer)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                <CheckCircle2 size={14} />
                {busyId === offer.id ? "Finalizing..." : "Finalize to Buyer Ledger"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </GlassBentoCard>
  );
}
