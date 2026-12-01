import { Bath, BedDouble, MapPin, Maximize2 } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../lib/api";
import { listingTypeLabel } from "../../lib/format";
import type { Property } from "../../types";
import { NairaPrice, StatusPill, TitleBadge } from "../../components/ui";

export function PropertyCard({ property }: { property: Property }) {
  const cover = resolveMediaUrl(property.images[0]);

  return (
    <Link
      to={`/properties/${property.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-stone">
        {cover ? (
          <img
            src={cover}
            alt={property.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-ink-faint">
            No photo
          </div>
        )}
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs">
            {listingTypeLabel(property.listing_type)}
          </span>
          {property.status === "reserved" && <StatusPill status="reserved" />}
        </div>
        <div className="absolute bottom-3 left-3">
          <TitleBadge docType={property.title_document_type} verified={property.title_verified} compact />
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <NairaPrice
            amount={property.price_ngn}
            period={property.rent_period}
            className="text-xl font-semibold"
          />
          <h3 className="mt-1.5 line-clamp-1 text-base font-semibold text-ink group-hover:underline">
            {property.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">
              {property.area ? `${property.area}, ` : ""}
              {property.city}, {property.state}
            </span>
          </p>
        </div>

        <div className="mt-4 flex items-center gap-4 border-t border-line pt-3 text-xs text-ink-muted">
          {property.bedrooms > 0 && (
            <span className="inline-flex items-center gap-1">
              <BedDouble size={13} /> {property.bedrooms} bd
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="inline-flex items-center gap-1">
              <Bath size={13} /> {property.bathrooms} ba
            </span>
          )}
          {property.area_sqm > 0 && (
            <span className="inline-flex items-center gap-1 font-mono">
              <Maximize2 size={12} /> {property.area_sqm} m²
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
