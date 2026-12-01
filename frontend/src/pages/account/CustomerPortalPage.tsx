import { useEffect, useState } from "react";
import { Calendar, HandCoins, ReceiptText } from "lucide-react";
import { Link } from "react-router-dom";
import { GlassBentoCard, StatusPill } from "../../components/ui";
import { inspectionsApi, offersApi, transactionsApi } from "../../lib/api";
import { formatDate, formatDateTime, formatNaira } from "../../lib/format";
import type { Inspection, Offer, Transaction } from "../../types";

export function CustomerPortalPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);

  function load() {
    offersApi.list().then(setOffers).catch(() => {});
    transactionsApi.listMine().then(setTxns).catch(() => {});
    inspectionsApi.list().then(setInspections).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Customer Portal</h1>
          <p className="text-sm text-ink-muted">
            Track your offers, booked property inspections, and verified purchase/rental receipts.
          </p>
        </div>
        <Link
          to="/properties"
          className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"
        >
          Explore Listings
        </Link>
      </div>

      <GlassBentoCard title={`My Offers & Reservations (${offers.length})`} icon={<HandCoins size={15} />}>
        <div className="space-y-3">
          {offers.length === 0 ? (
            <p className="text-xs text-ink-muted">No offers submitted yet.</p>
          ) : (
            offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/80 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={offer.status} />
                    <span className="font-mono text-sm font-semibold text-ink">
                      {formatNaira(offer.offered_amount_ngn)}
                    </span>
                  </div>
                  <Link
                    to={`/properties/${offer.property?.slug ?? ""}`}
                    className="mt-1 block text-sm font-medium text-ink hover:underline"
                  >
                    {offer.property?.title}
                  </Link>
                </div>
                {offer.status === "submitted" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await offersApi.updateStatus(offer.id, { status: "cancelled" });
                      load();
                    }}
                    className="rounded-full border border-line px-3 py-1.5 text-xs text-danger hover:bg-red-50"
                  >
                    Cancel Offer
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </GlassBentoCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassBentoCard title={`My Closed Deals (${txns.length})`} icon={<ReceiptText size={15} />}>
          <div className="space-y-3">
            {txns.length === 0 ? (
              <p className="text-xs text-ink-muted">No finalized transactions yet.</p>
            ) : (
              txns.map((t) => (
                <div key={t.id} className="rounded-2xl border border-line bg-white/80 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-ink">{t.reference_code}</span>
                    <span className="text-ink-faint">{formatDate(t.closed_at)}</span>
                  </div>
                  <p className="mt-1 font-medium text-ink">{t.property?.title}</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-emerald-700">
                    Total Paid: {formatNaira(t.total_paid_ngn)}
                  </p>
                </div>
              ))
            )}
          </div>
        </GlassBentoCard>

        <GlassBentoCard title={`My Inspections (${inspections.length})`} icon={<Calendar size={15} />}>
          <div className="space-y-3">
            {inspections.length === 0 ? (
              <p className="text-xs text-ink-muted">No inspections booked yet.</p>
            ) : (
              inspections.map((i) => (
                <div key={i.id} className="rounded-2xl border border-line bg-white/80 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={i.status} />
                    <span className="font-mono text-xs text-ink-muted">
                      {formatDateTime(i.scheduled_at)}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-ink">{i.property?.title}</p>
                  <p className="text-xs text-ink-muted">Host: {i.host?.name}</p>
                </div>
              ))
            )}
          </div>
        </GlassBentoCard>
      </div>
    </div>
  );
}
