import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CityBentoGrid,
  FeaturedProjectsShowcase,
  HeroSection,
  PropertyCard,
  ServicesAccordion,
} from "../../features/marketplace";
import { propertiesApi } from "../../lib/api";
import type { Property } from "../../types";

export function HomePage() {
  const [featured, setFeatured] = useState<Property[]>([]);
  const [latest, setLatest] = useState<Property[]>([]);

  useEffect(() => {
    propertiesApi.listPublic({ featured_only: true }).then(setFeatured).catch(() => {});
    propertiesApi.listPublic().then((rows) => setLatest(rows.slice(0, 6))).catch(() => {});
  }, []);

  return (
    <div>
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
