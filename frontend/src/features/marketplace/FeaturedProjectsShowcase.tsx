import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn, formatNaira, listingTypeLabel } from "../../lib/format";
import { getPropertyCoverThumb } from "../../lib/media";
import type { Property } from "../../types";

interface FeaturedProjectsShowcaseProps {
  properties: Property[];
}

const FILTER_TABS = [
  { key: "all", label: "All Featured" },
  { key: "buy", label: "Residential Sales" },
  { key: "off_plan", label: "Off-Plan" },
  { key: "rent", label: "Leasing" },
];

export function FeaturedProjectsShowcase({ properties }: FeaturedProjectsShowcaseProps) {
  const [tab, setTab] = useState("all");
  const [activeId, setActiveId] = useState<string>("");

  const filtered = properties
    .filter((p) => tab === "all" || p.listing_type === tab)
    .slice(0, 4);

  const selectedId = filtered.some((p) => p.id === activeId)
    ? activeId
    : filtered[0]?.id ?? "";

  if (properties.length === 0) return null;

  return (
    <section className="border-t border-line bg-stone/60 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
              Featured Properties
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Select a listing to preview architectural highlights and verified Naira pricing.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  tab === item.key
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-ink-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 space-y-3">
          {filtered.map((item) => {
            const isActive = item.id === selectedId;
            return (
              <div
                key={item.id}
                onMouseEnter={() => setActiveId(item.id)}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "cursor-pointer rounded-3xl border p-4 transition-all sm:p-5",
                  isActive
                    ? "border-ink bg-ink text-white shadow-xl"
                    : "border-line bg-white text-ink hover:border-line-strong",
                )}
              >
                <div className="grid items-center gap-5 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <img
                      src={getPropertyCoverThumb(item)}
                      alt={item.title}
                      loading="lazy"
                      className={cn(
                        "w-full rounded-2xl object-cover transition-all",
                        isActive ? "h-44" : "h-20",
                      )}
                    />
                  </div>
                  <div className="md:col-span-4">
                    <span
                      className={cn(
                        "text-[11px] font-medium uppercase tracking-wider",
                        isActive ? "text-white/60" : "text-ink-faint",
                      )}
                    >
                      {listingTypeLabel(item.listing_type)} · {item.area || item.city}, {item.state}
                    </span>
                    <h3 className="mt-1 text-xl font-semibold">{item.title}</h3>
                    <p
                      className={cn(
                        "mt-1 font-mono text-sm",
                        isActive ? "text-white/85" : "text-ink-muted",
                      )}
                    >
                      {formatNaira(item.price_ngn)}
                    </p>
                  </div>
                  <div className="flex flex-col items-start justify-between gap-4 md:col-span-5 md:flex-row md:items-center">
                    <p
                      className={cn(
                        "line-clamp-2 text-sm",
                        isActive ? "text-white/75" : "text-ink-muted",
                      )}
                    >
                      {item.summary}
                    </p>
                    {isActive && (
                      <Link
                        to={`/properties/${item.slug}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-stone"
                      >
                        View Details <ArrowUpRight size={14} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
