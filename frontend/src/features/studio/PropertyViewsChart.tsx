import { Eye } from "lucide-react";
import { GlassBentoCard } from "../../components/ui";
import type { StudioAnalytics } from "../../types";

export function PropertyViewsChart({ analytics }: { analytics: StudioAnalytics }) {
  const max = Math.max(...analytics.views_series.map((s) => s.views), 1);

  return (
    <GlassBentoCard title="Property Views" icon={<Eye size={15} />}>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-4xl font-semibold text-ink">
          {analytics.total_views}
        </span>
        <span className="text-xs font-medium text-emerald-700">Total impressions</span>
      </div>

      <div className="mt-6 flex h-36 items-end justify-between gap-3 px-2">
        {analytics.views_series.map((bar, idx) => {
          const heightPct = Math.max(20, Math.round((bar.views / max) * 100));
          const highlight = idx === 4;
          return (
            <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-28 w-full items-end justify-center">
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-3 rounded-full transition-all ${
                    highlight
                      ? "bg-gradient-to-t from-accent to-indigo-300"
                      : "bg-stone border border-line"
                  }`}
                />
              </div>
              <span className="font-mono text-[10px] text-ink-faint">{bar.label}</span>
            </div>
          );
        })}
      </div>
    </GlassBentoCard>
  );
}
