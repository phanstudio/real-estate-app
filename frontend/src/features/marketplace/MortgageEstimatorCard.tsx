import { useState } from "react";
import { Calculator } from "lucide-react";
import { formatNaira } from "../../lib/format";

export function MortgageEstimatorCard({ priceNgn }: { priceNgn: number }) {
  const [downPercent, setDownPercent] = useState(30);
  const [years, setYears] = useState(10);
  const annualRate = 0.18; // Typical Nigerian mortgage benchmark

  const principal = priceNgn * (1 - downPercent / 100);
  const monthlyRate = annualRate / 12;
  const n = years * 12;
  const monthly =
    principal > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) /
        (Math.pow(1 + monthlyRate, n) - 1)
      : 0;

  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <div className="mb-3 flex items-center gap-2">
        <Calculator size={16} className="text-ink-muted" />
        <h3 className="text-sm font-semibold text-ink">Nigerian Mortgage & Installment Estimator</h3>
      </div>

      <div className="space-y-3 text-xs">
        <div>
          <div className="mb-1 flex justify-between text-ink-muted">
            <span>Equity Down Payment ({downPercent}%)</span>
            <span className="font-mono text-ink">{formatNaira(priceNgn * (downPercent / 100))}</span>
          </div>
          <input
            type="range"
            min={10}
            max={70}
            step={5}
            value={downPercent}
            onChange={(e) => setDownPercent(Number(e.target.value))}
            className="w-full accent-ink"
          />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-ink-muted">
            <span>Tenor</span>
            <span className="font-mono text-ink">{years} years</span>
          </div>
          <input
            type="range"
            min={2}
            max={20}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="w-full accent-ink"
          />
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-xs text-ink-muted">Est. Monthly Payment (18% p.a.)</span>
        <span className="font-mono text-base font-semibold text-ink">
          {formatNaira(Math.round(monthly))}
        </span>
      </div>
    </div>
  );
}
