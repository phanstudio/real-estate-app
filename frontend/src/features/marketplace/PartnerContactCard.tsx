import { BadgeCheck, Calendar, HandCoins, MessageSquare, Star } from "lucide-react";
import { NairaPrice } from "../../components/ui";
import { formatNaira } from "../../lib/format";
import type { PropertyDetail } from "../../types";

interface PartnerContactCardProps {
  property: PropertyDetail;
  onBookInspection: () => void;
  onMakeOffer: () => void;
  onStartChat: () => void;
  canTransact: boolean;
  agentRating?: number | null;
  agentReviewCount?: number;
}

export function PartnerContactCard({
  property,
  onBookInspection,
  onMakeOffer,
  onStartChat,
  canTransact,
  agentRating = null,
  agentReviewCount = 0,
}: PartnerContactCardProps) {
  const partner = property.agent ?? property.landlord ?? property.creator;

  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-md">
      {/* Airbnb-style Price + Agent Rating Header right above CTAs */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
        <NairaPrice
          amount={property.price_ngn}
          period={property.rent_period}
          className="text-2xl font-bold"
        />
        <div className="flex items-center gap-1 text-xs font-medium text-ink">
          <Star size={13} className="fill-amber-400 text-amber-400" />
          {agentRating !== null && agentReviewCount > 0 ? (
            <>
              <span className="font-semibold">{agentRating.toFixed(1)}</span>
              <span className="text-ink-muted">
                ({agentReviewCount} {agentReviewCount === 1 ? "review" : "reviews"})
              </span>
            </>
          ) : (
            <span className="text-ink-muted">New</span>
          )}
        </div>
      </div>

      {/* Primary Actions right below price */}
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={onMakeOffer}
          disabled={!canTransact}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <HandCoins size={16} /> Make Offer / Reserve
        </button>

        <button
          type="button"
          onClick={onBookInspection}
          disabled={!canTransact}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-stone px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-stone/80 disabled:opacity-50"
        >
          <Calendar size={16} /> Book Viewing
        </button>

        <button
          type="button"
          onClick={onStartChat}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-medium text-ink hover:bg-stone"
        >
          <MessageSquare size={14} /> Message Agent / Landlord
        </button>
      </div>

      {/* Compact total move-in summary */}
      <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-xs">
        <span className="text-ink-muted">Total initial move-in</span>
        <div className="text-right">
          <span className="font-mono font-semibold text-ink">
            {formatNaira(property.total_initial_ngn)}
          </span>
          <a
            href="#fee-breakdown"
            className="ml-2 font-medium text-ink-muted underline hover:text-ink"
          >
            Breakdown
          </a>
        </div>
      </div>

      {/* Compact Agent Footer */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-xs font-semibold text-ink">
              {partner?.agency_name || partner?.name || "Urbanova Partner"}
            </p>
            {partner?.is_verified_partner && (
              <BadgeCheck size={14} className="shrink-0 text-emerald-600" />
            )}
          </div>
          <p className="truncate text-[11px] text-ink-muted">
            {partner?.name} · <span className="capitalize">{partner?.role}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
