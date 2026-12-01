import { cn } from "../../lib/format";

const STYLES: Record<string, string> = {
  draft: "border-zinc-300 bg-zinc-100 text-zinc-700",
  pending_review: "border-amber-300 bg-amber-50 text-amber-800",
  changes_requested: "border-orange-300 bg-orange-50 text-orange-800",
  rejected: "border-red-300 bg-red-50 text-red-700",
  published: "border-emerald-300 bg-emerald-50 text-emerald-800",
  reserved: "border-indigo-300 bg-indigo-50 text-indigo-800",
  sold: "border-ink bg-ink text-white",
  rented: "border-ink bg-ink text-white",
  submitted: "border-zinc-300 bg-zinc-100 text-zinc-800",
  accepted: "border-indigo-300 bg-indigo-50 text-indigo-800",
  payment_pending_verification: "border-amber-300 bg-amber-50 text-amber-800",
  completed: "border-emerald-300 bg-emerald-50 text-emerald-800",
  declined: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-zinc-200 bg-zinc-100 text-zinc-500",
  requested: "border-amber-300 bg-amber-50 text-amber-800",
  confirmed: "border-emerald-300 bg-emerald-50 text-emerald-800",
};

const LABELS: Record<string, string> = {
  draft: "Draft",
  pending_review: "Pending Review",
  changes_requested: "Changes Requested",
  rejected: "Rejected",
  published: "Published",
  reserved: "Reserved",
  sold: "Sold",
  rented: "Rented",
  submitted: "Submitted",
  accepted: "Accepted",
  payment_pending_verification: "Payment Pending Admin",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
  requested: "Requested",
  confirmed: "Confirmed",
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
        STYLES[status] ?? "border-line bg-stone text-ink-muted",
        className,
      )}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
