import { cn, formatNaira, rentPeriodSuffix } from "../../lib/format";

interface NairaPriceProps {
  amount: number;
  period?: string;
  compact?: boolean;
  className?: string;
}

export function NairaPrice({
  amount,
  period = "one_time",
  compact = false,
  className,
}: NairaPriceProps) {
  const suffix = rentPeriodSuffix(period);
  return (
    <span className={cn("font-mono tabular-nums tracking-tight text-ink", className)}>
      {formatNaira(amount, compact)}
      {suffix && <span className="ml-1 font-sans text-xs font-normal text-ink-muted">{suffix}</span>}
    </span>
  );
}
