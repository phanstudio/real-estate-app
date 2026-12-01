import { Link } from "react-router-dom";

const CITIES = [
  {
    state: "Lagos",
    title: "Lagos Island & Lekki",
    subtitle: "Ikoyi, Banana Island, VI, Lekki Phase 1",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    span: "md:col-span-2 md:row-span-2 min-h-[280px]",
  },
  {
    state: "Abuja (FCT)",
    title: "Abuja FCT",
    subtitle: "Maitama, Guzape, Wuse II",
    image:
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=80",
    span: "min-h-[160px]",
  },
  {
    state: "Rivers",
    title: "Port Harcourt",
    subtitle: "Old GRA & New GRA",
    image:
      "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80",
    span: "min-h-[160px]",
  },
  {
    state: "Oyo",
    title: "Ibadan",
    subtitle: "Jericho GRA & Bodija",
    image:
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80",
    span: "md:col-span-2 min-h-[160px]",
  },
];

export function CityBentoGrid() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
            Browse by Nigerian Cities
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Curated districts with verified Certificates of Occupancy and Governor&apos;s Consent.
          </p>
        </div>
        <Link
          to="/properties"
          className="text-xs font-semibold uppercase tracking-wider text-ink underline underline-offset-4"
        >
          View All Markets
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-4 md:grid-rows-2">
        {CITIES.map((city) => (
          <Link
            key={city.state}
            to={`/properties?state=${encodeURIComponent(city.state)}`}
            className={`group relative overflow-hidden rounded-3xl border border-line ${city.span}`}
          >
            <img
              src={city.image}
              alt={city.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <h3 className="text-lg font-semibold">{city.title}</h3>
              <p className="text-xs text-white/80">{city.subtitle}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
