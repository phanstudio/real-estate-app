import { ChevronDown, ChevronUp } from "lucide-react";

interface RoomStepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export function RoomStepper({ label, value, onChange, min = 0, max = 20 }: RoomStepperProps) {
  return (
    <div className="flex flex-col items-center justify-between rounded-2xl border border-line bg-white/80 px-3 py-3 text-center">
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="rounded-full p-1 text-ink-muted hover:bg-stone hover:text-ink disabled:opacity-30"
        aria-label={`Increase ${label}`}
      >
        <ChevronUp size={15} />
      </button>
      <span className="my-1 font-mono text-2xl font-semibold text-ink">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="rounded-full p-1 text-ink-muted hover:bg-stone hover:text-ink disabled:opacity-30"
        aria-label={`Decrease ${label}`}
      >
        <ChevronDown size={15} />
      </button>
      <span className="mt-1 text-[11px] font-medium text-ink-muted">{label}</span>
    </div>
  );
}
