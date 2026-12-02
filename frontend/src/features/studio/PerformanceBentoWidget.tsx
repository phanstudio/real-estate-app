import { TrendingUp } from "lucide-react";
import { GlassBentoCard } from "../../components/ui";
import { formatNaira } from "../../lib/format";
import type { StudioAnalytics } from "../../types";

export function PerformanceBentoWidget({ analytics }: { analytics: StudioAnalytics }) {
  const publishRate =
    analytics.total_listings > 0
      ? Math.round((analytics.published_count / analytics.total_listings) * 100)
      : 0;

  return (
    <GlassBentoCard
      title="Property Performance"
      icon={<TrendingUp size={15} />}
      className="flex flex-col justify-between"
    >
      <div className="space-y-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-4xl font-semibold tabular-nums text-ink">
              {publishRate}%
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium tabular-nums text-emerald-700">
              {analytics.published_count} live / {analytics.total_listings} total
            </span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-black/6">
            <div
              style={{ width: `${publishRate}%` }}
              className="h-full rounded-full bg-ink transition-all duration-300"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-white/75 p-4">
          <p className="text-xs text-ink-muted">Published Portfolio Value</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatNaira(analytics.portfolio_value_ngn, true)}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-xs">
        <div>
          <span className="block text-ink-faint">Closed Vol.</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">
            {formatNaira(analytics.closed_volume_ngn, true)}
          </strong>
        </div>
        <div>
          <span className="block text-ink-faint">Active Offers</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">
            {analytics.active_offers_count}
          </strong>
        </div>
        <div>
          <span className="block text-ink-faint">Viewings</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">
            {analytics.upcoming_inspections_count}
          </strong>
        </div>
      </div>
    </GlassBentoCard>
  );
}
