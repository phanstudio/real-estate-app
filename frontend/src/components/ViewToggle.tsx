import { LayoutGrid, List } from "lucide-react";

interface ViewToggleProps {
  view: "grid" | "list";
  onChange: (view: "grid" | "list") => void;
}

export function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="glass flex items-center gap-0.5 rounded-sm2 p-0.5">
      <button
        onClick={() => onChange("grid")}
        aria-label="Grid view"
        aria-pressed={view === "grid"}
        className={`flex h-8 w-8 items-center justify-center rounded-sm2 transition-colors ${
          view === "grid" ? "bg-white/[0.08] text-ink" : "text-ink-faint hover:text-ink-dim"
        }`}
      >
        <LayoutGrid size={15} strokeWidth={1.75} />
      </button>
      <button
        onClick={() => onChange("list")}
        aria-label="List view"
        aria-pressed={view === "list"}
        className={`flex h-8 w-8 items-center justify-center rounded-sm2 transition-colors ${
          view === "list" ? "bg-white/[0.08] text-ink" : "text-ink-faint hover:text-ink-dim"
        }`}
      >
        <List size={15} strokeWidth={1.75} />
      </button>
    </div>
  );
}
