import { useState } from "react";
import { Calculator } from "lucide-react";
import { cn, formatNaira } from "../../lib/format";

const TENOR_PRESETS = [5, 10, 15, 20];

export function MortgageEstimatorCard({ priceNgn }: { priceNgn: number }) {
  const [downPercent, setDownPercent] = useState(30);
  const [years, setYears] = useState(10);
  const annualRate = 0.18; // Typical Nigerian mortgage benchmark

  const downAmount = priceNgn * (downPercent / 100);
  const principal = priceNgn - downAmount;
  const monthlyRate = annualRate / 12;
  const n = years * 12;
  const monthly =
    principal > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) /
        (Math.pow(1 + monthlyRate, n) - 1)
      : 0;

  return (
    <div className="surface-card rounded-3xl bg-white p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator size={16} className="text-ink-muted" />
          <h3 className="text-sm font-semibold text-ink">Mortgage &amp; Installment</h3>
        </div>
        <span className="rounded-full bg-stone px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-ink-muted">
          18% p.a.
        </span>
      </div>

      {/* Primary Hero Metric first (uxpeak metric anchoring) */}
      <div className="mt-3 border-b border-line pb-4">
        <p className="text-xs text-ink-muted">Estimated monthly repayment</p>
        <p className="mt-1 font-mono text-2xl font-bold tabular-nums tracking-tight text-ink">
          {formatNaira(Math.round(monthly))}
          <span className="ml-1 font-sans text-xs font-normal text-ink-muted">/month</span>
        </p>

        {/* Visual split bar: Equity vs Financed Principal */}
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-stone">
          <div
            style={{ width: `${downPercent}%` }}
            className="bg-ink transition-all duration-200"
          />
          <div
            style={{ width: `${100 - downPercent}%` }}
            className="bg-emerald-500/75 transition-all duration-200"
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink" />
            Equity: <strong className="font-mono text-ink">{formatNaira(downAmount, true)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500/75" />
            Loan: <strong className="font-mono text-ink">{formatNaira(principal, true)}</strong>
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-4 text-xs">
        <div>
          <div className="mb-1.5 flex justify-between">
            <span className="font-medium text-ink">Down Payment ({downPercent}%)</span>
            <span className="font-mono tabular-nums text-ink-muted">{formatNaira(downAmount)}</span>
          </div>
          <input
            type="range"
            min={10}
            max={70}
            step={5}
            value={downPercent}
            onChange={(e) => setDownPercent(Number(e.target.value))}
            aria-label="Equity down payment percentage"
            className="w-full accent-ink"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-medium text-ink">Repayment Tenor</span>
            <span className="font-mono tabular-nums text-ink-muted">{years} years</span>
          </div>
          <div className="mb-2 grid grid-cols-4 gap-1.5">
            {TENOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setYears(preset)}
                className={cn(
                  "rounded-lg border py-1 font-mono text-xs font-medium tabular-nums transition-colors",
                  years === preset
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-stone/60 text-ink-muted hover:text-ink",
                )}
              >
                {preset}y
              </button>
            ))}
          </div>
          <input
            type="range"
            min={2}
            max={20}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            aria-label="Repayment tenor in years"
            className="w-full accent-ink"
          />
        </div>
      </div>
    </div>
  );
}
