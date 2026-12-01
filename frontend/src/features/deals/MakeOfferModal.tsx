import { useState } from "react";
import { Combobox, Modal, type ComboboxOption } from "../../components/ui";
import { offersApi } from "../../lib/api";
import { formatNaira } from "../../lib/format";
import type { DealType, PropertyDetail } from "../../types";

const DEAL_OPTIONS: ComboboxOption[] = [
  { value: "purchase", label: "Outright Purchase" },
  { value: "rental", label: "Annual Rental Lease" },
  { value: "shortlet", label: "Shortlet Reservation" },
];

interface MakeOfferModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyDetail;
  onSuccess: () => void;
}

export function MakeOfferModal({ open, onClose, property, onSuccess }: MakeOfferModalProps) {
  const defaultType: DealType =
    property.listing_type === "rent"
      ? "rental"
      : property.listing_type === "shortlet"
        ? "shortlet"
        : "purchase";

  const [dealType, setDealType] = useState<DealType>(defaultType);
  const [amount, setAmount] = useState(String(property.price_ngn));
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await offersApi.create({
        property_id: property.id,
        deal_type: dealType,
        offered_amount_ngn: Number(amount) || property.price_ngn,
        message,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit offer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Make Offer / Reserve Property"
      subtitle={`${property.title} · Asking ${formatNaira(property.price_ngn)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Combobox
          label="Deal Type"
          options={DEAL_OPTIONS}
          value={dealType}
          onChange={(v) => setDealType((v as DealType) || "purchase")}
          clearable={false}
        />

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Offered Base Amount (₦)
          </span>
          <input
            type="number"
            min={1000}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Terms & Notes for Agent / Landlord
          </span>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share proposed payment timeline, move-in date, or legal review note..."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </label>

        {error && <p className="text-xs text-danger">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-sm text-ink-muted hover:bg-stone"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-ink px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Offer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
