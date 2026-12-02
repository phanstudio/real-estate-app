import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import {
  PerformanceBentoWidget,
  PipelineStatusStrip,
  PropertyViewsChart,
} from "../../features/studio";
import { catalogApi } from "../../lib/api";
import type { StudioAnalytics } from "../../types";

export function StudioOverviewPage() {
  const [analytics, setAnalytics] = useState<StudioAnalytics | null>(null);

  useEffect(() => {
    catalogApi.getStudioAnalytics().then(setAnalytics).catch(() => {});
  }, []);

  if (!analytics) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="skeleton-shimmer h-12 w-72 rounded-2xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="skeleton-shimmer h-24 rounded-3xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="skeleton-shimmer h-72 rounded-3xl" />
          <div className="skeleton-shimmer h-72 rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Uploader Studio</h1>
          <p className="text-sm text-ink-muted">
            Create property drafts, link partners, and track Admin review approvals.
          </p>
        </div>
        <Link
          to="/studio/properties/new"
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-medium text-white hover:opacity-90"
        >
          <Plus size={14} /> Create Property Draft
        </Link>
      </div>

      <PipelineStatusStrip analytics={analytics} />

      <div className="grid gap-6 lg:grid-cols-2">
        <PerformanceBentoWidget analytics={analytics} />
        <PropertyViewsChart analytics={analytics} />
      </div>
    </div>
  );
}
