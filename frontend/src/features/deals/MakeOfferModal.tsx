import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Combobox, Modal, type ComboboxOption } from "../../components/ui";
import { useFormDraft } from "../../hooks/useFormDraft";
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
  const navigate = useNavigate();
  const defaultType: DealType =
    property.listing_type === "rent"
      ? "rental"
      : property.listing_type === "shortlet"
        ? "shortlet"
        : "purchase";

  const {
    values: draft,
    setValues: setDraft,
    restored,
    clearDraft,
  } = useFormDraft(`offer:${property.id}`, {
    dealType: defaultType as string,
    amount: String(property.price_ngn),
    message: "",
  });
  const dealType = (draft.dealType as DealType) || defaultType;
  const amount = draft.amount;
  const message = draft.message;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedAmount, setSubmittedAmount] = useState<number | null>(null);

  function handleClose() {
    setSubmittedAmount(null);
    setError("");
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const offered = Number(amount) || property.price_ngn;
    try {
      await offersApi.create({
        property_id: property.id,
        deal_type: dealType,
        offered_amount_ngn: offered,
        message,
      });
      clearDraft();
      setSubmittedAmount(offered);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit offer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={submittedAmount !== null ? "Offer Submitted!" : "Make Offer / Reserve Property"}
      subtitle={`${property.title} · Asking ${formatNaira(property.price_ngn)}`}
    >
      {submittedAmount !== null ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-emerald-950">
                  Your offer of {formatNaira(submittedAmount)} has been sent
                </p>
                <p className="mt-1 text-xs text-emerald-900/80">
                  The agent and landlord have received your offer and will respond shortly.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-line bg-stone/50 p-4 text-xs text-ink-muted">
            <p className="font-semibold text-ink">What happens next</p>
            <p>1. Agent / landlord reviews and accepts your offer.</p>
            <p>2. Payment proof is submitted and verified.</p>
            <p>3. Your official purchase/rental receipt appears in your Customer Portal.</p>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink-muted hover:bg-stone"
            >
              Continue Browsing
            </button>
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate("/account");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-5 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              Track Offer in My Portal <ArrowRight size={13} />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {restored && (
            <div className="flex items-center justify-between rounded-xl bg-stone px-3 py-2 text-[11px] text-ink-muted">
              <span>Draft restored from your previous session.</span>
              <button type="button" onClick={clearDraft} className="font-semibold text-ink underline">
                Clear draft
              </button>
            </div>
          )}
          <Combobox
            label="Deal Type"
            options={DEAL_OPTIONS}
            value={dealType}
            onChange={(v) => setDraft((prev) => ({ ...prev, dealType: v || "purchase" }))}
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
              onChange={(e) => setDraft((prev) => ({ ...prev, amount: e.target.value }))}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 font-mono text-sm text-ink"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Terms &amp; Notes for Agent / Landlord
            </span>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setDraft((prev) => ({ ...prev, message: e.target.value }))}
              placeholder="Share proposed payment timeline, move-in date, or legal review note..."
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>

          {error && <p className="text-xs text-danger">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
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
      )}
    </Modal>
  );
}
