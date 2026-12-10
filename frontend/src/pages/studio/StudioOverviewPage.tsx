import { useEffect, useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PerformanceBentoWidget, PipelineStatusStrip, PropertyViewsChart } from "../../features/studio";
import { catalogApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import type { StudioAnalytics } from "../../types";

function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function StudioOverviewPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<StudioAnalytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    catalogApi
      .getStudioAnalytics()
      .then(setAnalytics)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load your studio analytics"));
  }, []);

  if (error) {
    return <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-danger">{error}</div>;
  }

  if (!analytics) {
    return (
      <div className="space-y-5" aria-busy="true">
        <div className="skeleton-shimmer h-12 w-72 rounded-2xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="skeleton-shimmer h-24 rounded-[18px]" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="skeleton-shimmer h-72 rounded-[18px] lg:col-span-5" />
          <div className="skeleton-shimmer h-72 rounded-[18px] lg:col-span-7" />
        </div>
      </div>
    );
  }

  const firstName = user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Create drafts, link partners, and track admin review approvals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/studio/kyc"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink hover:bg-stone"
          >
            <ShieldCheck size={14} /> Identity KYC
          </Link>
          <Link
            to="/studio/properties/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-brand-hover"
          >
            <Plus size={14} /> Create Property Draft
          </Link>
        </div>
      </div>

      <PipelineStatusStrip analytics={analytics} />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <PerformanceBentoWidget analytics={analytics} />
        </div>
        <div className="min-w-0 lg:col-span-7">
          <PropertyViewsChart analytics={analytics} />
        </div>
      </div>
    </div>
  );
}
