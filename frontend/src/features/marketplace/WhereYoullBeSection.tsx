import { useState } from "react";
import { MapPin } from "lucide-react";
import type { PropertyDetail } from "../../types";
import { PropertyMapView } from "./PropertyMapView";

interface WhereYoullBeSectionProps {
  property: PropertyDetail;
}

export function WhereYoullBeSection({ property }: WhereYoullBeSectionProps) {
  const [mapUnavailable, setMapUnavailable] = useState(false);

  const locationHeadline = [property.area, property.city, property.state]
    .filter(Boolean)
    .join(", ");

  return (
    <section className="border-t border-line pt-7">
      <h2 className="font-display text-xl font-semibold text-ink">Where you&apos;ll be</h2>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
        <MapPin size={14} className="shrink-0" />
        <span>{property.address || locationHeadline}</span>
      </p>

      <div className="mt-4">
        {!mapUnavailable &&
        typeof property.latitude === "number" &&
        typeof property.longitude === "number" ? (
          <PropertyMapView
            properties={[property]}
            onFallbackToList={() => setMapUnavailable(true)}
          />
        ) : (
          <div className="flex flex-col items-start justify-between gap-2 rounded-3xl border border-line bg-stone/60 p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-ink">{locationHeadline}</p>
              <p className="mt-1 text-xs text-ink-muted">
                Exact directions and gate access details are shared once your viewing is confirmed.
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-ink shadow-xs">
              {property.state}
            </span>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        Located in <strong className="text-ink">{property.area || property.city}</strong>,{" "}
        {property.state}. Exact pin and viewing arrival instructions are provided upon booking.
      </p>
    </section>
  );
}
