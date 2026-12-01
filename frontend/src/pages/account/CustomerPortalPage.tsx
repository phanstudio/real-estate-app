import { useEffect, useState } from "react";
import { AlertTriangle, Bell, Calendar, HandCoins, Heart, ReceiptText, Star, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { GlassBentoCard, StatusPill } from "../../components/ui";
import { PriorityRebookModal } from "../../features/deals";
import { ReviewModal } from "../../features/reviews/ReviewModal";
import {
  inspectionsApi,
  offersApi,
  propertiesApi,
  reviewsApi,
  transactionsApi,
  type ReviewPromptItem,
} from "../../lib/api";
import { formatDate, formatDateTime, formatNaira } from "../../lib/format";
import type {
  Inspection,
  Offer,
  SavedPropertyItem,
  SearchAlertItem,
  Transaction,
} from "../../types";

export function CustomerPortalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [saved, setSaved] = useState<SavedPropertyItem[]>([]);
  const [alerts, setAlerts] = useState<SearchAlertItem[]>([]);
  const [prompts, setPrompts] = useState<ReviewPromptItem[]>([]);
  const [activePrompt, setActivePrompt] = useState<ReviewPromptItem | null>(null);
  const [rebookInsp, setRebookInsp] = useState<Inspection | null>(null);
  const [toast, setToast] = useState("");

  function load() {
    offersApi.list().then(setOffers).catch(() => {});
    transactionsApi.listMine().then(setTxns).catch(() => {});
    inspectionsApi
      .list()
      .then((rows) => {
        setInspections(rows);
        const deepRebookId = searchParams.get("priority_rebook");
        if (deepRebookId) {
          const match = rows.find((r) => r.id === deepRebookId && r.priority_rebook_eligible);
          if (match) setRebookInsp(match);
        }
      })
      .catch(() => {});
    propertiesApi.listSaved().then(setSaved).catch(() => {});
    propertiesApi.listAlerts().then(setAlerts).catch(() => {});
    reviewsApi.listPendingPrompts().then(setPrompts).catch(() => {});
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Customer Portal</h1>
          <p className="text-sm text-ink-muted">
            Track your offers, booked viewings, saved listings, search alerts, and verified receipts.
          </p>
        </div>
        <Link
          to="/properties"
          className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"
        >
          Explore Listings
        </Link>
      </div>

      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          {toast}
        </div>
      )}

      {prompts.length > 0 && (
        <div className="space-y-2.5">
          {prompts.map((prompt) => (
            <div
              key={prompt.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5"
            >
              <div className="flex items-center gap-2.5">
                <Star size={16} className="fill-amber-400 text-amber-500" />
                <div>
                  <p className="text-xs font-semibold text-ink">
                    {prompt.trigger_type === "rebook_followup"
                      ? "How did your priority rebooked viewing go?"
                      : "Share a verified review for your recent viewing"}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {prompt.property?.title} · Host: {prompt.agent?.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActivePrompt(prompt)}
                  className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                >
                  Rate &amp; Write
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await reviewsApi.dismissPrompt(prompt.id);
                    setToast(res.message);
                    load();
                  }}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-xs text-ink-muted hover:text-ink"
                >
                  {prompt.dismiss_count === 0 ? "Remind me once later" : "No thanks"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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
                <div key={i.id} className="rounded-2xl border border-line bg-white/80 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={i.status} />
                    <span className="font-mono text-xs text-ink-muted">
                      {formatDateTime(i.scheduled_at)}
                    </span>
                  </div>
                  <p className="font-medium text-ink">{i.property?.title}</p>
                  <p className="text-xs text-ink-muted">Host: {i.host?.name}</p>

                  {i.priority_rebook_eligible && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle size={13} /> We&apos;re sorry — this viewing was{" "}
                        {i.is_no_show ? "missed" : "cancelled"} by the agent.
                      </p>
                      {i.cancellation_reason && (
                        <p className="mt-0.5 text-[11px]">{i.cancellation_reason}</p>
                      )}
                      <button
                        type="button"
                        onClick={() => setRebookInsp(i)}
                        className="mt-2 rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-white"
                      >
                        Priority Rebook (Pick Earliest Slot)
                      </button>
                    </div>
                  )}

                  {i.status === "confirmed" && new Date(i.scheduled_at).getTime() < Date.now() && (
                    <button
                      type="button"
                      onClick={async () => {
                        await inspectionsApi.cancelOrNoShow(i.id, {
                          reason: "Agent did not arrive for the scheduled viewing.",
                          is_no_show: true,
                        });
                        setToast("No-show logged. We've unlocked priority rebook slots for you.");
                        load();
                      }}
                      className="text-[11px] font-medium text-danger underline"
                    >
                      Report Agent No-Show
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </GlassBentoCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassBentoCard title={`Saved Listings (${saved.length})`} icon={<Heart size={15} />}>
          <div className="space-y-3">
            {saved.length === 0 ? (
              <p className="text-xs text-ink-muted">No saved listings yet.</p>
            ) : (
              saved.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/80 p-3.5"
                >
                  <div>
                    <Link
                      to={`/properties/${item.property.slug}`}
                      className="text-sm font-medium text-ink hover:underline"
                    >
                      {item.property.title}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {item.property.area}, {item.property.state} · {formatNaira(item.property.price_ngn)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await propertiesApi.unsaveProperty(item.property_id);
                      load();
                    }}
                    className="rounded-full p-2 text-ink-muted hover:bg-stone hover:text-danger"
                    aria-label="Remove saved listing"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </GlassBentoCard>

        <GlassBentoCard title={`Watched Search Alerts (${alerts.length})`} icon={<Bell size={15} />}>
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <p className="text-xs text-ink-muted">No search alerts set yet.</p>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/80 p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{alert.label}</p>
                    <p className="text-[11px] text-ink-faint">
                      Watching since {formatDate(alert.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await propertiesApi.deleteAlert(alert.id);
                      load();
                    }}
                    className="rounded-full p-2 text-ink-muted hover:bg-stone hover:text-danger"
                    aria-label="Delete search alert"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </GlassBentoCard>
      </div>

      <PriorityRebookModal
        inspection={rebookInsp}
        onClose={() => {
          setRebookInsp(null);
          if (searchParams.has("priority_rebook")) {
            searchParams.delete("priority_rebook");
            setSearchParams(searchParams, { replace: true });
          }
        }}
        onSuccess={() => {
          setToast("Priority viewing confirmed! We'll check in with you afterward.");
          load();
        }}
      />

      {activePrompt && (
        <ReviewModal
          open={Boolean(activePrompt)}
          onClose={() => setActivePrompt(null)}
          propertyId={activePrompt.property_id}
          propertyTitle={activePrompt.property?.title ?? "Property"}
          promptId={activePrompt.id}
          onSubmitted={(status, flagReason) => {
            if (status === "held") {
              setToast(`Your review was held by moderation: ${flagReason ?? "Policy check"}`);
            } else {
              setToast("Thank you! Your verified review has been sent for quick moderation.");
            }
            load();
          }}
        />
      )}
    </div>
  );
}
