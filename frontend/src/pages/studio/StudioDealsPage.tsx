import { useEffect, useState } from "react";
import { Calendar, Check, HandCoins, X } from "lucide-react";
import { GlassBentoCard, StatusPill } from "../../components/ui";
import { MarkOfferPaidModal } from "../../features/deals";
import { inspectionsApi, offersApi } from "../../lib/api";
import { formatDateTime, formatNaira } from "../../lib/format";
import type { Inspection, Offer } from "../../types";

export function StudioDealsPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [payingOffer, setPayingOffer] = useState<Offer | null>(null);

  function load() {
    offersApi.list().then(setOffers).catch(() => {});
    inspectionsApi.list().then(setInspections).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Offers & Viewings</h1>
        <p className="text-sm text-ink-muted">
          Accept customer offers, mark offline payments for Admin confirmation, and manage viewings.
        </p>
      </div>

      <GlassBentoCard title={`Incoming Customer Offers (${offers.length})`} icon={<HandCoins size={15} />}>
        <div className="space-y-3">
          {offers.length === 0 ? (
            <p className="text-xs text-ink-muted">No customer offers received yet.</p>
          ) : (
            offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-white/80 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={offer.status} />
                    <span className="font-mono text-sm font-semibold text-ink">
                      {formatNaira(offer.offered_amount_ngn)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">{offer.property?.title}</p>
                  <p className="text-xs text-ink-muted">
                    Customer: {offer.customer?.name} ({offer.customer?.phone || offer.customer?.email})
                  </p>
                  {offer.message && <p className="mt-1 text-xs text-ink-faint">&ldquo;{offer.message}&rdquo;</p>}
                </div>

                <div className="flex flex-wrap gap-2">
                  {offer.status === "submitted" && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await offersApi.updateStatus(offer.id, { status: "accepted" });
                          load();
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                      >
                        <Check size={12} /> Accept Offer
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await offersApi.updateStatus(offer.id, { status: "declined" });
                          load();
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs text-danger"
                      >
                        <X size={12} /> Decline
                      </button>
                    </>
                  )}
                  {(offer.status === "accepted" || offer.status === "submitted") && (
                    <button
                      type="button"
                      onClick={() => setPayingOffer(offer)}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-medium text-amber-900"
                    >
                      Mark Paid → Admin Verify
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </GlassBentoCard>

      <GlassBentoCard title={`Scheduled Inspections (${inspections.length})`} icon={<Calendar size={15} />}>
        <div className="space-y-3">
          {inspections.length === 0 ? (
            <p className="text-xs text-ink-muted">No inspections scheduled.</p>
          ) : (
            inspections.map((insp) => (
              <div
                key={insp.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-white/80 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={insp.status} />
                    <span className="font-mono text-xs text-ink">{formatDateTime(insp.scheduled_at)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">{insp.property?.title}</p>
                  <p className="text-xs text-ink-muted">
                    Visitor: {insp.customer?.name} · Mode: {insp.mode.replace("_", " ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  {insp.status === "requested" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await inspectionsApi.update(insp.id, { status: "confirmed" });
                        load();
                      }}
                      className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                    >
                      Confirm Slot
                    </button>
                  )}
                  {insp.status === "confirmed" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await inspectionsApi.update(insp.id, { status: "completed" });
                        load();
                      }}
                      className="rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-emerald-800"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </GlassBentoCard>

      <MarkOfferPaidModal
        offer={payingOffer}
        onClose={() => setPayingOffer(null)}
        onSuccess={load}
      />
    </div>
  );
}
