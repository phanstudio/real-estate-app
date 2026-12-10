import { StackedBarChart } from "../../components/charts";
import { DashCard } from "../../components/ui";
import type { StudioAnalytics } from "../../types";

export function PropertyViewsChart({ analytics }: { analytics: StudioAnalytics }) {
  return (
    <DashCard
      className="h-full"
      title="Property Views"
      subtitle="Estimated spread by time of day"
      action={
        <span className="font-display text-xl font-semibold tabular-nums text-ink">
          {analytics.total_views.toLocaleString("en-NG")}
          <span className="ml-1 text-[11px] font-normal text-ink-faint">total</span>
        </span>
      }
    >
      <StackedBarChart
        data={analytics.views_series.map((s) => ({ label: s.label, primary: s.views }))}
        primaryLabel="Views"
        height={200}
      />
    </DashCard>
  );
}
