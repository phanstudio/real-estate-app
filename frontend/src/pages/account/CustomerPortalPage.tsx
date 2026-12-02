import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  HandCoins,
  Heart,
  ReceiptText,
  Star,
  Trash2,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { GlassBentoCard, StatusPill } from "../../components/ui";
import { PriorityRebookModal } from "../../features/deals";
import { ReviewModal } from "../../features/reviews/ReviewModal";
import {
  inspectionsApi,
  offersApi,
  propertiesApi,
  resolveMediaUrl,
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

  const activeOffersCount = offers.filter(
    (o) => o.status === "submitted" || o.status === "accepted",
  ).length;
  const upcomingInspectionsCount = inspections.filter(
    (i) => i.status === "requested" || i.status === "confirmed",
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Customer Portal
          </h1>
          <p className="text-sm text-ink-muted">
            Track your offers, booked viewings, saved listings, search alerts, and verified receipts.
          </p>
        </div>
        <Link to="/properties" className="btn-primary px-4 py-2.5 text-xs">
          Explore Listings <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* At-a-glance KPI Summary Strip (uxpeak metric hierarchy) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="surface-card rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Active Offers</span>
            <HandCoins size={14} />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink">
            {activeOffersCount}
          </p>
        </div>
        <div className="surface-card rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Scheduled Viewings</span>
            <Calendar size={14} />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink">
            {upcomingInspectionsCount}
          </p>
        </div>
        <div className="surface-card rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Saved Homes</span>
            <Heart size={14} />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink">
            {saved.length}
          </p>
        </div>
        <div className="surface-card rounded-2xl bg-white p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Search Alerts</span>
            <Bell size={14} />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink">
            {alerts.length}
          </p>
        </div>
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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-white/60 p-4">
              <div>
                <p className="text-xs font-medium text-ink">No offers submitted yet</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  When you make an offer or reserve a property, live status updates appear here.
                </p>
              </div>
              <Link to="/properties" className="btn-tertiary px-3.5 py-1.5 text-xs">
                Browse Homes
              </Link>
            </div>
          ) : (
            offers.map((offer) => {
              const thumb = offer.property?.cover_image
                ? resolveMediaUrl(offer.property.cover_image)
                : "";
              return (
                <div
                  key={offer.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/85 p-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone text-ink-faint">
                      {thumb ? (
                        <img src={thumb} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Building2 size={16} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusPill status={offer.status} />
                        <span className="font-mono text-sm font-semibold tabular-nums text-ink">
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
                  </div>
                  {offer.status === "submitted" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await offersApi.updateStatus(offer.id, { status: "cancelled" });
                        load();
                      }}
                      className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium text-danger transition-colors hover:bg-red-50"
                    >
                      Cancel Offer
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </GlassBentoCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassBentoCard title={`My Closed Deals (${txns.length})`} icon={<ReceiptText size={15} />}>
          <div className="space-y-3">
            {txns.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong bg-white/60 p-4">
                <p className="text-xs font-medium text-ink">No finalized receipts yet</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Completed purchases and rental agreements generate verified NGN receipts here.
                </p>
              </div>
            ) : (
              txns.map((t) => (
                <div key={t.id} className="rounded-2xl border border-line bg-white/85 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-ink">{t.reference_code}</span>
                    <span className="tabular-nums text-ink-faint">{formatDate(t.closed_at)}</span>
                  </div>
                  <p className="mt-1 font-medium text-ink">{t.property?.title}</p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-700">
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-white/60 p-4">
                <div>
                  <p className="text-xs font-medium text-ink">No viewings scheduled</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Book an in-person or live video walkthrough on any listing.
                  </p>
                </div>
                <Link to="/properties" className="btn-tertiary px-3 py-1.5 text-xs">
                  Find a Property
                </Link>
              </div>
            ) : (
              inspections.map((i) => (
                <div key={i.id} className="space-y-2 rounded-2xl border border-line bg-white/85 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={i.status} />
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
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
                        className="btn-primary mt-2 px-3.5 py-1.5 text-[11px]"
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-white/60 p-4">
                <div>
                  <p className="text-xs font-medium text-ink">Your shortlist is empty</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Tap the heart icon on any listing to compare your favourites here.
                  </p>
                </div>
                <Link to="/properties" className="btn-tertiary px-3 py-1.5 text-xs">
                  Explore
                </Link>
              </div>
            ) : (
              saved.map((item) => {
                const cover = item.property.images?.[0]
                  ? resolveMediaUrl(item.property.images[0])
                  : "";
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/85 p-3.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-stone text-ink-faint">
                        {cover ? (
                          <img src={cover} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Building2 size={16} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <Link
                          to={`/properties/${item.property.slug}`}
                          className="block truncate text-sm font-medium text-ink hover:underline"
                        >
                          {item.property.title}
                        </Link>
                        <p className="truncate text-xs tabular-nums text-ink-muted">
                          {item.property.area}, {item.property.state} ·{" "}
                          <span className="font-mono font-medium text-ink">
                            {formatNaira(item.property.price_ngn)}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await propertiesApi.unsaveProperty(item.property_id);
                        load();
                      }}
                      className="rounded-full p-2 text-ink-muted transition-colors hover:bg-stone hover:text-danger"
                      aria-label="Remove saved listing"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </GlassBentoCard>

        <GlassBentoCard title={`Watched Search Alerts (${alerts.length})`} icon={<Bell size={15} />}>
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-white/60 p-4">
                <div>
                  <p className="text-xs font-medium text-ink">No active search alerts</p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Save a filtered search to get notified the moment matching properties publish.
                  </p>
                </div>
                <Link to="/properties" className="btn-tertiary px-3 py-1.5 text-xs">
                  Search &amp; Watch
                </Link>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/85 p-3.5"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{alert.label}</p>
                    <p className="text-[11px] tabular-nums text-ink-faint">
                      Watching since {formatDate(alert.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await propertiesApi.deleteAlert(alert.id);
                      load();
                    }}
                    className="rounded-full p-2 text-ink-muted transition-colors hover:bg-stone hover:text-danger"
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
