import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "../../lib/format";

interface DeltaChipProps {
  value: number;
  /** Suffix like "%" or "" */
  suffix?: string;
  tone?: "teal" | "amber" | "neutral";
  className?: string;
}

/** Small "↗ 26" change indicator used next to KPI numbers. */
export function DeltaChip({ value, suffix = "", tone = "teal", className }: DeltaChipProps) {
  const Icon = value < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
        tone === "teal" && "border-chart-3/40 bg-chart-4/50 text-chart-1",
        tone === "amber" && "border-chart-2/40 bg-chart-2/15 text-amber-800",
        tone === "neutral" && "border-line bg-stone text-ink-muted",
        className,
      )}
    >
      <Icon size={11} strokeWidth={2.5} />
      {Math.abs(value)}
      {suffix}
    </span>
  );
}
