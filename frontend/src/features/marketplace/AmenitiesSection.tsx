import { useState } from "react";
import {
  ArrowUpDown,
  Camera,
  Car,
  CheckCircle2,
  Cpu,
  Droplets,
  Dumbbell,
  Film,
  Home,
  Route,
  ShieldCheck,
  Sparkles,
  Sun,
  UtensilsCrossed,
  Waves,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "../../components/ui";

const AMENITY_ICON_MAP: Record<string, LucideIcon> = {
  "24/7 Power Supply": Zap,
  "Solar Inverter Hybrid": Sun,
  "Gated Estate Security": ShieldCheck,
  "CCTV Surveillance": Camera,
  "Swimming Pool": Waves,
  "Fitted Kitchen": UtensilsCrossed,
  "Boys' Quarters (BQ)": Home,
  "Smart Home Automation": Cpu,
  Elevator: ArrowUpDown,
  "Gym & Wellness": Dumbbell,
  "Water Treatment Plant": Droplets,
  "Cinema Room": Film,
  "Rooftop Terrace": Sparkles,
  "Interlocked Access Road": Route,
  "Ample Parking": Car,
  "Fibre Internet Ready": Wifi,
};

function getAmenityIcon(name: string): LucideIcon {
  if (AMENITY_ICON_MAP[name]) return AMENITY_ICON_MAP[name];
  const lower = name.toLowerCase();
  if (lower.includes("power") || lower.includes("generator")) return Zap;
  if (lower.includes("solar")) return Sun;
  if (lower.includes("security") || lower.includes("gated")) return ShieldCheck;
  if (lower.includes("cctv") || lower.includes("camera")) return Camera;
  if (lower.includes("pool")) return Waves;
  if (lower.includes("kitchen")) return UtensilsCrossed;
  if (lower.includes("smart")) return Cpu;
  if (lower.includes("elevator") || lower.includes("lift")) return ArrowUpDown;
  if (lower.includes("gym") || lower.includes("fitness")) return Dumbbell;
  if (lower.includes("water")) return Droplets;
  if (lower.includes("cinema")) return Film;
  if (lower.includes("terrace") || lower.includes("balcony")) return Sparkles;
  if (lower.includes("road")) return Route;
  if (lower.includes("parking") || lower.includes("garage")) return Car;
  if (lower.includes("wifi") || lower.includes("fibre") || lower.includes("internet")) return Wifi;
  return CheckCircle2;
}

interface AmenitiesSectionProps {
  amenities: string[];
}

export function AmenitiesSection({ amenities }: AmenitiesSectionProps) {
  const [showAll, setShowAll] = useState(false);

  if (!amenities.length) return null;

  const preview = amenities.slice(0, 8);
  const hasMore = amenities.length > 8;

  return (
    <section className="border-t border-line pt-7">
      <h2 className="font-display text-xl font-semibold text-ink">What this place offers</h2>

      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
        {preview.map((item) => {
          const Icon = getAmenityIcon(item);
          return (
            <div key={item} className="flex items-center gap-3.5 text-sm text-ink">
              <Icon size={20} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
              <span>{item}</span>
            </div>
          );
        })}
      </div>

      {hasMore && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-6 rounded-xl border border-ink px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-stone"
        >
          Show all {amenities.length} amenities
        </button>
      )}

      <Modal
        open={showAll}
        onClose={() => setShowAll(false)}
        title="What this place offers"
        subtitle={`${amenities.length} features & estate amenities`}
      >
        <div className="max-h-[60vh] divide-y divide-line overflow-y-auto pr-1">
          {amenities.map((item) => {
            const Icon = getAmenityIcon(item);
            return (
              <div key={item} className="flex items-center gap-3.5 py-3.5 text-sm text-ink">
                <Icon size={20} strokeWidth={1.75} className="shrink-0 text-ink-muted" />
                <span>{item}</span>
              </div>
            );
          })}
        </div>
      </Modal>
    </section>
  );
}
