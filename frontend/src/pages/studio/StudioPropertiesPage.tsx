import { useEffect, useState } from "react";
import { Building2, Edit3, Plus, Send, Trash2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Combobox,
  EmptyState,
  GlassBentoCard,
  NairaPrice,
  StatusPill,
  TitleBadge,
  type ComboboxOption,
} from "../../components/ui";
import { propertiesApi } from "../../lib/api";
import { getPropertyCoverThumb } from "../../lib/media";
import type { Property } from "../../types";

const STATUS_OPTIONS: ComboboxOption[] = [
  { value: "", label: "All Statuses" },
  { value: "draft", label: "Drafts" },
  { value: "pending_review", label: "Pending Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "published", label: "Published Live" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
  { value: "rented", label: "Rented" },
];

export function StudioPropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get("status") ?? "";
  const [items, setItems] = useState<Property[]>([]);

  function load() {
    propertiesApi.listMine(statusFilter || undefined).then(setItems).catch(() => {});
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">My Listings & Drafts</h1>
          <p className="text-sm text-ink-muted">
            New uploads start as private drafts until submitted and approved by Admin.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-52">
            <Combobox
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(v) => setSearchParams(v ? { status: v } : {})}
              placeholder="Filter by status"
            />
          </div>
          <Link
            to="/studio/properties/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-medium text-white"
          >
            <Plus size={14} /> New Draft
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Building2 size={20} />}
          title="No listings in this view"
          description="Create a new property draft and submit it to the Admin review pipeline."
        />
      ) : (
        <div className="space-y-3">
          {items.map((prop) => (
            <GlassBentoCard key={prop.id} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <img
                  src={getPropertyCoverThumb(prop)}
                  alt={prop.title}
                  loading="lazy"
                  className="h-20 w-24 shrink-0 rounded-2xl bg-stone object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={prop.status} />
                    <TitleBadge docType={prop.title_document_type} verified={prop.title_verified} compact />
                  </div>
                  <h3 className="mt-1.5 font-semibold text-ink">{prop.title}</h3>
                  <p className="text-xs text-ink-muted">
                    {prop.area || prop.city}, {prop.state} ·{" "}
                    <NairaPrice amount={prop.price_ngn} period={prop.rent_period} />
                  </p>
                  {prop.review_notes && (prop.status === "changes_requested" || prop.status === "rejected") && (
                    <p className="mt-1 text-xs text-orange-800">Note: {prop.review_notes}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(prop.status === "draft" || prop.status === "changes_requested") && (
                  <button
                    type="button"
                    onClick={async () => {
                      await propertiesApi.submitForReview(prop.id);
                      load();
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
                  >
                    <Send size={12} /> Submit Review
                  </button>
                )}
                <Link
                  to={`/studio/properties/${prop.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink hover:bg-stone"
                >
                  <Edit3 size={12} /> Edit
                </Link>
                {(prop.status === "draft" || prop.status === "rejected") && (
                  <button
                    type="button"
                    onClick={async () => {
                      await propertiesApi.deleteDraft(prop.id);
                      load();
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-2 text-xs font-medium text-danger hover:bg-red-50"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            </GlassBentoCard>
          ))}
        </div>
      )}
    </div>
  );
}
