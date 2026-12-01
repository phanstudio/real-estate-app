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
      <div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-4xl font-semibold text-ink">{publishRate}%</span>
          <span className="text-xs font-medium text-emerald-700">
            {analytics.published_count} live / {analytics.total_listings} total
          </span>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-ink-muted">Published Portfolio Value</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-ink">
            {formatNaira(analytics.portfolio_value_ngn, true)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-xs">
        <div>
          <span className="block text-ink-faint">Closed Vol.</span>
          <strong className="font-mono text-ink">
            {formatNaira(analytics.closed_volume_ngn, true)}
          </strong>
        </div>
        <div>
          <span className="block text-ink-faint">Active Offers</span>
          <strong className="font-mono text-ink">{analytics.active_offers_count}</strong>
        </div>
        <div>
          <span className="block text-ink-faint">Viewings</span>
          <strong className="font-mono text-ink">{analytics.upcoming_inspections_count}</strong>
        </div>
      </div>
    </GlassBentoCard>
  );
}
