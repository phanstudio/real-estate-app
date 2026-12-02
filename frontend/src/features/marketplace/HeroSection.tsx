import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { HeroSearchBar } from "./HeroSearchBar";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 pb-14 sm:px-6 lg:px-8 lg:pt-8">
      <div className="relative flex min-h-[480px] flex-col justify-between overflow-hidden rounded-[2rem] border border-line bg-stone p-6 sm:min-h-[540px] sm:p-10">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=85"
          alt="Modern Nigerian architectural villa"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/25" />

        <div className="relative z-10 grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-6xl lg:leading-[1.03]">
              A Modern Nigerian Real Estate Firm.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
              We curate architectural homes, titled plots, and commercial developments across Lagos,
              Abuja, and Port Harcourt.
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-8">
          <HeroSearchBar />
        </div>
      </div>
    </section>
  );
}
