import { cn } from "../../lib/format";
import { CHART_COLORS } from "./scale";

export interface GaugeSegment {
  label: string;
  value: number;
  color: string;
}

interface SemiGaugeProps {
  segments: GaugeSegment[];
  centerValue: string | number;
  centerLabel: string;
  className?: string;
}

const ARC_PATH = "M 12 62 A 50 50 0 0 1 112 62";
const GAP = 2.2; // gap between segments, in pathLength units (0-100)

/** Half-donut gauge split into coloured segments, with a big number in the middle. */
export function SemiGauge({ segments, centerValue, centerLabel, className }: SemiGaugeProps) {
  const visible = segments.filter((s) => s.value > 0);
  const total = visible.reduce((acc, s) => acc + s.value, 0);
  const gapTotal = visible.length > 1 ? GAP * (visible.length - 1) : 0;
  const usable = 100 - gapTotal;

  let offset = 0;
  const arcs = visible.map((s) => {
    const length = (s.value / total) * usable;
    const arc = { ...s, length, start: offset };
    offset += length + GAP;
    return arc;
  });

  return (
    <div className={cn("relative w-full max-w-[180px]", className)}>
      <svg viewBox="0 0 124 70" className="w-full" role="img" aria-label={`${centerValue} ${centerLabel}`}>
        <path
          d={ARC_PATH}
          fill="none"
          stroke={CHART_COLORS.track}
          strokeWidth={11}
          pathLength={100}
        />
        {arcs.map((a) => (
          <path
            key={a.label}
            d={ARC_PATH}
            fill="none"
            stroke={a.color}
            strokeWidth={11}
            pathLength={100}
            strokeDasharray={`${a.length} ${100 - a.length}`}
            strokeDashoffset={-a.start}
          >
            <title>{`${a.label}: ${a.value}`}</title>
          </path>
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center leading-none">
        <span className="font-display text-2xl font-semibold tabular-nums text-ink">{centerValue}</span>
        <span className="mt-1 text-[10px] text-ink-faint">{centerLabel}</span>
      </div>
    </div>
  );
}
