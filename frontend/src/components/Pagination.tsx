import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  total?: number;
  pageSize?: number;
}

export function Pagination({ page, totalPages, onChange, total, pageSize }: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = total !== undefined && pageSize ? (page - 1) * pageSize + 1 : null;
  const end = total !== undefined && pageSize ? Math.min(page * pageSize, total) : null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-5 py-3 sm:flex-row">
      {start !== null && end !== null && total !== undefined && (
        <p className="text-xs text-ink-faint">
          {start}–{end} of {total}
        </p>
      )}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="flex h-7 w-7 items-center justify-center rounded-sm2 border border-line text-ink-dim transition-colors hover:text-ink disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft size={14} strokeWidth={1.75} />
        </button>
        {pages.map((p, i) => {
          const prev = pages[i - 1];
          const gap = prev !== undefined && p - prev > 1;
          return (
            <span key={p} className="flex items-center gap-1">
              {gap && <span className="px-1 text-xs text-ink-faint">…</span>}
              <button
                onClick={() => onChange(p)}
                className={`flex h-7 min-w-7 items-center justify-center rounded-sm2 border px-1.5 font-mono text-xs transition-colors ${
                  p === page
                    ? "border-signal/40 bg-signal/10 text-signal"
                    : "border-line text-ink-dim hover:text-ink"
                }`}
              >
                {p}
              </button>
            </span>
          );
        })}
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="flex h-7 w-7 items-center justify-center rounded-sm2 border border-line text-ink-dim transition-colors hover:text-ink disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight size={14} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
