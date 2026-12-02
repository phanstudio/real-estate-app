import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Combobox,
  GlassBentoCard,
  NairaPrice,
  StatusPill,
  TitleBadge,
  type ComboboxOption,
} from "../../components/ui";
import { propertiesApi } from "../../lib/api";
import { getPropertyCoverThumb } from "../../lib/media";
import type { Property } from "../../types";

const STATUS_OPTS: ComboboxOption[] = [
  { value: "", label: "All Pipeline States" },
  { value: "draft", label: "Draft" },
  { value: "pending_review", label: "Pending Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "published", label: "Published" },
  { value: "reserved", label: "Reserved" },
  { value: "sold", label: "Sold" },
  { value: "rented", label: "Rented" },
];

export function AdminPropertiesPage() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Property[]>([]);

  function load() {
    propertiesApi.listAdminAll({ status: status || undefined, q: q || undefined }).then(setItems);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, q]);

  async function toggleFeatured(prop: Property) {
    await propertiesApi.update(prop.id, { is_featured: !prop.is_featured });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">All Properties</h1>
          <p className="text-sm text-ink-muted">
            Full cross-role visibility across drafts, live inventory, and closed properties.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title or district..."
            className="rounded-xl border border-line bg-white px-3.5 py-2 text-sm"
          />
          <div className="w-48">
            <Combobox options={STATUS_OPTS} value={status} onChange={setStatus} placeholder="Filter status" />
          </div>
        </div>
      </div>

      <GlassBentoCard className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-stone/70 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <th className="px-5 py-3.5">Property</th>
                <th className="px-5 py-3.5">Owner / Agent</th>
                <th className="px-5 py-3.5">Title</th>
                <th className="px-5 py-3.5">Price (₦)</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Featured</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-white/60">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={getPropertyCoverThumb(p)}
                        alt={p.title}
                        loading="lazy"
                        className="h-11 w-14 rounded-xl bg-stone object-cover"
                      />
                      <div>
                        <Link to={`/properties/${p.slug}`} className="font-medium text-ink hover:underline">
                          {p.title}
                        </Link>
                        <p className="text-xs text-ink-muted">
                          {p.area || p.city}, {p.state}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-ink-muted">
                    <p>Creator: {p.creator?.name}</p>
                    {p.agent && <p className="text-ink-faint">Agent: {p.agent.name}</p>}
                  </td>
                  <td className="px-5 py-3.5">
                    <TitleBadge docType={p.title_document_type} verified={p.title_verified} compact />
                  </td>
                  <td className="px-5 py-3.5">
                    <NairaPrice amount={p.price_ngn} period={p.rent_period} />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusPill status={p.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleFeatured(p)}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                        p.is_featured
                          ? "border-amber-300 bg-amber-50 text-amber-600"
                          : "border-line bg-white text-ink-faint"
                      }`}
                      title="Toggle featured"
                    >
                      <Star size={14} fill={p.is_featured ? "currentColor" : "none"} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassBentoCard>
    </div>
  );
}
