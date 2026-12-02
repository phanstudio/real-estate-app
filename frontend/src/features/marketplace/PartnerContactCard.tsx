import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Calendar, HandCoins, Info, MessageSquare, Star } from "lucide-react";
import { FeeBreakdownCard, NairaPrice } from "../../components/ui";
import { cn, formatNaira } from "../../lib/format";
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
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!breakdownOpen) return;
    function handleOutside(e: MouseEvent) {
      if (popoverContainerRef.current && !popoverContainerRef.current.contains(e.target as Node)) {
        setBreakdownOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBreakdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [breakdownOpen]);

  function handleToggleBreakdown() {
    if (!breakdownOpen) {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (rect) {
        const spaceBelow = window.innerHeight - rect.bottom;
        setOpenAbove(spaceBelow < 260 && rect.top >= 260);
      }
    }
    setBreakdownOpen((prev) => !prev);
  }

  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-md">
      {/* Pricing Header: Base price on top, Total initial move-in with breakdown popup directly below */}
      <div ref={popoverContainerRef} className="relative border-b border-line pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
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

        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="shrink-0 text-ink-muted">Total initial move-in</span>
          <div className="flex items-center gap-1.5">
            <span className="whitespace-nowrap font-mono text-sm font-semibold text-ink">
              {formatNaira(property.total_initial_ngn)}
            </span>
            <button
              ref={triggerRef}
              type="button"
              onClick={handleToggleBreakdown}
              aria-expanded={breakdownOpen}
              aria-haspopup="dialog"
              aria-label="View Nigerian fee breakdown"
              title="View Nigerian fee breakdown"
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                breakdownOpen
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-stone/70 text-ink-muted hover:border-ink/40 hover:bg-stone hover:text-ink",
              )}
            >
              <Info size={13} />
            </button>
          </div>
        </div>

        {breakdownOpen && (
          <div
            role="dialog"
            aria-label="Nigerian Fee Breakdown"
            className={cn(
              "absolute right-0 z-50 w-[min(22rem,calc(100vw-3rem))]",
              openAbove ? "bottom-full mb-2" : "top-full mt-2",
            )}
          >
            <FeeBreakdownCard
              baseAmount={property.price_ngn}
              agencyFee={property.agency_fee_ngn}
              legalFee={property.legal_fee_ngn}
              cautionFee={property.caution_fee_ngn}
              serviceCharge={property.service_charge_ngn}
              variant="popover"
              onClose={() => setBreakdownOpen(false)}
            />
          </div>
        )}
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

      {/* Compact Agent Footer */}
      {/* <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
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
      </div> */}
    </div>
  );
}
