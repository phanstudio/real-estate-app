import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { HeroSearchBar } from "./HeroSearchBar";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 lg:px-8 lg:pt-12">
      <div className="grid items-end gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center rounded-full border border-line bg-stone px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
            Admin-Verified Nigerian Titles
          </span>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-6xl lg:leading-[1.03]">
            A Modern Nigerian Real Estate Firm.
          </h1>
        </div>
        <div className="flex flex-col items-start gap-4 lg:col-span-5 lg:items-end lg:text-right">
          <p className="max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
            We curate architectural homes, titled plots, and commercial developments across Lagos,
            Abuja, and Port Harcourt — with every listing reviewed before publishing.
          </p>
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-white hover:opacity-90"
          >
            Explore All Verified Properties <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      <div className="relative mt-8 overflow-hidden rounded-[2rem] border border-line bg-stone">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=85"
          alt="Modern Nigerian architectural villa"
          className="h-[340px] w-full object-cover sm:h-[460px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        <div className="relative z-10 -mt-28 px-4 pb-6 sm:px-8 sm:pb-8">
          <HeroSearchBar />
        </div>
      </div>
    </section>
  );
}
