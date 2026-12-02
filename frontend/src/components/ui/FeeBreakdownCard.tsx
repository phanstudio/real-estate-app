import { X } from "lucide-react";
import { cn, formatNaira } from "../../lib/format";

interface FeeBreakdownCardProps {
  baseAmount: number;
  agencyFee: number;
  legalFee: number;
  cautionFee: number;
  serviceCharge: number;
  periodLabel?: string;
  variant?: "card" | "popover";
  onClose?: () => void;
}

export function FeeBreakdownCard({
  baseAmount,
  agencyFee,
  legalFee,
  cautionFee,
  serviceCharge,
  periodLabel,
  variant = "card",
  onClose,
}: FeeBreakdownCardProps) {
  const total = baseAmount + agencyFee + legalFee + cautionFee + serviceCharge;
  const rows = [
    { label: periodLabel ? `Base Price (${periodLabel})` : "Base Property Price", value: baseAmount },
    { label: "Agency / Brokerage Fee", value: agencyFee },
    { label: "Legal & Agreement Fee", value: legalFee },
    { label: "Refundable Caution Deposit", value: cautionFee },
    { label: "Annual Service Charge", value: serviceCharge },
  ].filter((r, idx) => idx === 0 || r.value > 0);

  return (
    <div
      className={cn(
        variant === "popover"
          ? "surface-elevated rounded-2xl bg-white p-4"
          : "rounded-2xl border border-line bg-stone/70 p-4",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold text-ink">Nigerian Fee Breakdown</p>
          <span className="rounded-md bg-stone px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
            NGN
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fee breakdown"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-stone hover:text-ink"
          >
            <X size={13} />
          </button>
        )}
      </div>
      <div className="space-y-2 text-xs sm:text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3">
            <span className="text-ink-muted">{row.label}</span>
            <span className="font-mono font-medium tabular-nums text-ink">
              {formatNaira(row.value)}
            </span>
          </div>
        ))}
        <div className="mt-2.5 flex items-baseline justify-between border-t border-line pt-2.5 font-semibold text-ink">
          <span className="text-xs sm:text-sm">Total Initial Outlay</span>
          <span className="font-mono text-base font-bold tabular-nums">{formatNaira(total)}</span>
        </div>
      </div>
    </div>
  );
}
