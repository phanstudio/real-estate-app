import { Link } from "react-router-dom";
import { GlassBentoCard } from "../../components/ui";
import type { StudioAnalytics } from "../../types";

export function PipelineStatusStrip({ analytics }: { analytics: StudioAnalytics }) {
  const pills = [
    { label: "Drafts (Private)", count: analytics.draft_count, status: "draft" },
    { label: "Pending Review", count: analytics.pending_review_count, status: "pending_review" },
    { label: "Needs Changes", count: analytics.changes_requested_count, status: "changes_requested" },
    { label: "Published Live", count: analytics.published_count, status: "published" },
    { label: "Sold / Rented", count: analytics.closed_count, status: "sold" },
  ];

  return (
    <GlassBentoCard title="Review Pipeline Status">
      <div className="grid gap-3 sm:grid-cols-5">
        {pills.map((item) => (
          <Link
            key={item.status}
            to={`/studio/properties?status=${item.status}`}
            className="rounded-2xl border border-line bg-white/80 p-4 transition-colors hover:border-ink"
          >
            <p className="text-xs text-ink-muted">{item.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-ink">{item.count}</p>
          </Link>
        ))}
      </div>
    </GlassBentoCard>
  );
}
