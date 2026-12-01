import { useEffect, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { Combobox, EmptyState, GlassBentoCard, StatusPill, type ComboboxOption } from "../../components/ui";
import { ReviewInspectorPane } from "../../features/admin";
import { propertiesApi } from "../../lib/api";
import { cn, formatNaira } from "../../lib/format";
import type { PropertyDetail } from "../../types";

const QUEUE_STATUS_OPTIONS: ComboboxOption[] = [
  { value: "pending_review", label: "Pending Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "rejected", label: "Rejected" },
  { value: "published", label: "Published Live" },
];

export function AdminReviewQueuePage() {
  const [queueStatus, setQueueStatus] = useState("pending_review");
  const [items, setItems] = useState<PropertyDetail[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  function load() {
    propertiesApi.listReviewQueue(queueStatus).then((rows) => {
      setItems(rows);
      setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : rows[0]?.id ?? ""));
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueStatus]);

  const selected = items.find((i) => i.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Property Review Pipeline
          </h1>
          <p className="text-sm text-ink-muted">
            Inspect drafts and edited listings, verify Nigerian title documents, and approve for
            publishing.
          </p>
        </div>
        <div className="w-56">
          <Combobox
            options={QUEUE_STATUS_OPTIONS}
            value={queueStatus}
            onChange={(v) => setQueueStatus(v || "pending_review")}
            clearable={false}
          />
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck size={22} />}
          title="Queue clear"
          description={`There are currently no properties in '${queueStatus.replace("_", " ")}' status.`}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassBentoCard className="space-y-2 p-3 lg:col-span-4">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "w-full rounded-2xl border p-3.5 text-left transition-colors",
                  item.id === selectedId
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white/80 hover:border-line-strong",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <StatusPill status={item.status} />
                  <span className="font-mono text-xs">{formatNaira(item.price_ngn, true)}</span>
                </div>
                <p className="mt-2 font-semibold">{item.title}</p>
                <p
                  className={cn(
                    "mt-0.5 text-xs",
                    item.id === selectedId ? "text-white/75" : "text-ink-muted",
                  )}
                >
                  By {item.creator?.name} · {item.area || item.city}, {item.state}
                </p>
              </button>
            ))}
          </GlassBentoCard>

          <div className="lg:col-span-8">
            {selected && <ReviewInspectorPane property={selected} onReviewed={load} />}
          </div>
        </div>
      )}
    </div>
  );
}
