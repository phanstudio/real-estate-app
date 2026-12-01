import { useCallback, useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { Link } from "react-router-dom";
import {
  CityBentoGrid,
  FeaturedProjectsShowcase,
  HeroSection,
  PropertyCard,
  ServicesAccordion,
} from "../../features/marketplace";
import { propertiesApi } from "../../lib/api";
import { cachePropertiesSnapshot, readListingsCache } from "../../lib/listings-cache";
import type { Property } from "../../types";

export function HomePage() {
  const [featured, setFeatured] = useState<Property[]>([]);
  const [latest, setLatest] = useState<Property[]>([]);
  const [offlineBanner, setOfflineBanner] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const loadHome = useCallback(async () => {
    setRetrying(true);
    try {
      const [featRows, allRows] = await Promise.all([
        propertiesApi.listPublic({ featured_only: true }),
        propertiesApi.listPublic(),
      ]);
      setFeatured(featRows);
      setLatest(allRows.slice(0, 6));
      cachePropertiesSnapshot("home", allRows.slice(0, 12));
      setOfflineBanner(false);
    } catch {
      const cached = readListingsCache<Property[]>("home");
      if (cached?.data?.length) {
        setLatest(cached.data.slice(0, 6));
        setFeatured(cached.data.filter((p) => p.is_featured));
      }
      setOfflineBanner(true);
    } finally {
      setRetrying(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  return (
    <div>
      {offlineBanner && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="flex items-center gap-2 font-medium">
              <WifiOff size={14} />
              Offline or slow connection — showing cached listings where available.
            </span>
            <button
              type="button"
              onClick={() => void loadHome()}
              disabled={retrying}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3 py-1 text-[11px] font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              <RefreshCw size={12} className={retrying ? "animate-spin" : ""} />
              {retrying ? "Retrying..." : "Retry"}
            </button>
          </div>
        </div>
      )}
      <HeroSection />
      <FeaturedProjectsShowcase properties={featured.length > 0 ? featured : latest} />
      <CityBentoGrid />

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
              Verified Residences & Plots
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Only admin-reviewed properties with verified Nigerian title documents appear here.
            </p>
          </div>
          <Link
            to="/properties"
            className="rounded-full border border-line px-4 py-2 text-xs font-medium text-ink hover:bg-stone"
          >
            Browse All
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {latest.map((item) => (
            <PropertyCard key={item.id} property={item} />
          ))}
        </div>
      </section>

      <ServicesAccordion />
    </div>
  );
}
