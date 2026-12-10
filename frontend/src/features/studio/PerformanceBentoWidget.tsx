import { CHART_COLORS, SemiGauge } from "../../components/charts";
import { DashCard } from "../../components/ui";
import { formatNaira } from "../../lib/format";
import type { StudioAnalytics } from "../../types";

export function PerformanceBentoWidget({ analytics }: { analytics: StudioAnalytics }) {
  const publishRate =
    analytics.total_listings > 0 ? Math.round((analytics.published_count / analytics.total_listings) * 100) : 0;
  const inProgress = analytics.draft_count + analytics.pending_review_count + analytics.changes_requested_count;

  return (
    <DashCard className="h-full" title="Property Performance" subtitle={`${analytics.total_listings} listings in your portfolio`}>
      <div className="flex items-center gap-5">
        <SemiGauge
          segments={[
            { label: "Live", value: analytics.published_count, color: CHART_COLORS.primary },
            { label: "In progress", value: inProgress, color: CHART_COLORS.amber },
            { label: "Closed", value: analytics.closed_count, color: CHART_COLORS.soft },
          ]}
          centerValue={`${publishRate}%`}
          centerLabel="live"
          className="shrink-0 basis-[46%]"
        />
        <ul className="min-w-0 flex-1 space-y-2 text-xs">
          {[
            { label: "Live", value: analytics.published_count, color: CHART_COLORS.primary },
            { label: "In progress", value: inProgress, color: CHART_COLORS.amber },
            { label: "Closed", value: analytics.closed_count, color: CHART_COLORS.soft },
          ].map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <span className="h-3.5 w-1 rounded-full" style={{ background: row.color }} />
                <strong className="font-semibold tabular-nums text-ink">{row.value}</strong>
              </span>
              <span className="text-ink-faint">{row.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 rounded-xl bg-chart-4/45 px-4 py-3">
        <p className="text-[11px] font-medium text-chart-1">Published portfolio value</p>
        <p className="mt-0.5 font-display text-2xl font-semibold tabular-nums text-ink">
          {formatNaira(analytics.portfolio_value_ngn, true)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4 text-xs">
        <div>
          <span className="block text-ink-faint">Closed vol.</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">
            {formatNaira(analytics.closed_volume_ngn, true)}
          </strong>
        </div>
        <div>
          <span className="block text-ink-faint">Active offers</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">{analytics.active_offers_count}</strong>
        </div>
        <div>
          <span className="block text-ink-faint">Viewings</span>
          <strong className="mt-0.5 block font-mono text-sm tabular-nums text-ink">
            {analytics.upcoming_inspections_count}
          </strong>
        </div>
      </div>
    </DashCard>
  );
}
