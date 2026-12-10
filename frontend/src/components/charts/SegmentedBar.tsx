import { cn } from "../../lib/format";

export interface Segment {
  label: string;
  value: number;
  color: string;
}

interface SegmentedBarProps {
  segments: Segment[];
  showLegend?: boolean;
  className?: string;
}

/** Proportional multi-colour bar with a dot legend underneath (e.g. listings by type). */
export function SegmentedBar({ segments, showLegend = true, className }: SegmentedBarProps) {
  const visible = segments.filter((s) => s.value > 0);
  const total = visible.reduce((acc, s) => acc + s.value, 0);

  return (
    <div className={cn("w-full", className)}>
      <div
        className="flex h-2.5 w-full gap-1 overflow-hidden"
        role="img"
        aria-label={segments.map((s) => `${s.label} ${s.value}`).join(", ")}
      >
        {total === 0 ? (
          <div className="h-full w-full rounded-full bg-chart-track" />
        ) : (
          visible.map((s) => (
            <div
              key={s.label}
              className="h-full rounded-full"
              style={{ flexGrow: s.value, flexBasis: 0, background: s.color, minWidth: 6 }}
              title={`${s.label}: ${s.value}`}
            />
          ))
        )}
      </div>
      {showLegend && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-ink-muted">
          {segments.map((s) => (
            <li key={s.label} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
              {s.label}
              <strong className="font-semibold tabular-nums text-ink">{s.value}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
