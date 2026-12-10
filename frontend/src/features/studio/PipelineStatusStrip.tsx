import { Link } from "react-router-dom";
import { CHART_COLORS } from "../../components/charts";
import type { StudioAnalytics } from "../../types";

/** Row of KPI tiles, one per review-pipeline stage, each linking to the filtered listings. */
export function PipelineStatusStrip({ analytics }: { analytics: StudioAnalytics }) {
  const tiles = [
    { label: "Drafts", hint: "Private", count: analytics.draft_count, status: "draft", color: CHART_COLORS.soft },
    { label: "Pending review", hint: "With admin", count: analytics.pending_review_count, status: "pending_review", color: CHART_COLORS.amber },
    { label: "Needs changes", hint: "Action needed", count: analytics.changes_requested_count, status: "changes_requested", color: CHART_COLORS.orange },
    { label: "Live", hint: "Published", count: analytics.published_count, status: "published", color: CHART_COLORS.primary },
    { label: "Sold / rented", hint: "Closed", count: analytics.closed_count, status: "sold", color: "var(--color-ink)" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {tiles.map((t) => (
        <Link
          key={t.status}
          to={`/studio/properties?status=${t.status}`}
          className="dash-card group flex items-start gap-3 p-4 transition-colors hover:border-line-strong"
        >
          <span className="mt-0.5 h-8 w-1 shrink-0 rounded-full" style={{ background: t.color }} />
          <span className="min-w-0">
            <span className="block truncate text-xs font-medium text-ink-muted group-hover:text-ink">{t.label}</span>
            <span className="mt-1 block font-display text-2xl font-semibold tabular-nums text-ink">{t.count}</span>
            <span className="block text-[10px] text-ink-faint">{t.hint}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
