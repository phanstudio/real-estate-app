import { BadgeCheck, Calendar, HandCoins, MessageSquare } from "lucide-react";
import type { PropertyDetail } from "../../types";

interface PartnerContactCardProps {
  property: PropertyDetail;
  onBookInspection: () => void;
  onMakeOffer: () => void;
  onStartChat: () => void;
  canTransact: boolean;
}

export function PartnerContactCard({
  property,
  onBookInspection,
  onMakeOffer,
  onStartChat,
  canTransact,
}: PartnerContactCardProps) {
  const partner = property.agent ?? property.landlord ?? property.creator;

  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
        Listing Representative
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold text-ink">
              {partner?.agency_name || partner?.name || "Urbanova Partner"}
            </h3>
            {partner?.is_verified_partner && (
              <BadgeCheck size={16} className="text-emerald-600" />
            )}
          </div>
          <p className="text-xs text-ink-muted">
            {partner?.name} · <span className="capitalize">{partner?.role}</span>
          </p>
        </div>
      </div>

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
          <Calendar size={16} /> Book Inspection
        </button>

        <button
          type="button"
          onClick={onStartChat}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-xs font-medium text-ink hover:bg-stone"
        >
          <MessageSquare size={14} /> Message Agent / Landlord
        </button>
      </div>
    </div>
  );
}
