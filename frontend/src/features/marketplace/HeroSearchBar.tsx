import { useMemo, useState } from "react";
import { LocateFixed, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCatalog } from "../../hooks/useCatalog";
import { catalogApi } from "../../lib/api";
import { cn } from "../../lib/format";
import { Combobox, type ComboboxOption } from "../../components/ui";

const TABS = [
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
  { value: "shortlet", label: "Shortlet" },
  { value: "land", label: "Land" },
  { value: "off_plan", label: "Off-Plan" },
];

const BED_OPTIONS: ComboboxOption[] = [
  { value: "1", label: "1+ Bedroom" },
  { value: "2", label: "2+ Bedrooms" },
  { value: "3", label: "3+ Bedrooms" },
  { value: "4", label: "4+ Bedrooms" },
  { value: "5", label: "5+ Bedrooms" },
];

const PRICE_OPTIONS: ComboboxOption[] = [
  { value: "25000000", label: "Up to ₦25M" },
  { value: "100000000", label: "Up to ₦100M" },
  { value: "250000000", label: "Up to ₦250M" },
  { value: "500000000", label: "Up to ₦500M" },
  { value: "1000000000", label: "Up to ₦1B+" },
];

export function HeroSearchBar() {
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const [listingType, setListingType] = useState("buy");
  const [locationState, setLocationState] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [locating, setLocating] = useState(false);
  const [nearMeNote, setNearMeNote] = useState("");

  const popularAreas = catalog.popular_areas ?? [
    { area: "Ikoyi", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Lekki Phase 1", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Victoria Island", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Maitama", city: "Abuja Municipal", state: "Abuja (FCT)" },
  ];

  function handleNearMe() {
    if (!navigator.geolocation) {
      setNearMeNote("Location is unavailable in this browser — pick a popular area below.");
      return;
    }
    setLocating(true);
    setNearMeNote("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await catalogApi.nearestArea(pos.coords.latitude, pos.coords.longitude);
          if (res.match) {
            setLocationState(`area:${res.match.state}|${res.match.area}`);
            setNearMeNote(`Nearest listed area: ${res.match.area}, ${res.match.state}`);
          } else {
            setNearMeNote("Could not match a nearby area — pick one below.");
          }
        } catch {
          setNearMeNote("Could not resolve nearby area right now.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setNearMeNote("Location permission declined — pick an area from our list.");
      },
      { timeout: 6000 },
    );
  }

  const locationOptions = useMemo<ComboboxOption[]>(() => {
    const opts: ComboboxOption[] = [];
    for (const st of catalog.locations) {
      opts.push({ value: `state:${st.state}`, label: st.state, subtitle: "All areas in state" });
      for (const ct of st.cities) {
        for (const area of ct.areas) {
          opts.push({
            value: `area:${st.state}|${area}`,
            label: `${area}, ${st.state}`,
            subtitle: ct.city,
          });
        }
      }
    }
    return opts;
  }, [catalog.locations]);

  const propertyTypeOptions = useMemo<ComboboxOption[]>(
    () => catalog.property_types.map((p) => ({ value: p.value, label: p.label })),
    [catalog.property_types],
  );

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("listing_type", listingType);
    if (locationState.startsWith("state:")) {
      params.set("state", locationState.replace("state:", ""));
    } else if (locationState.startsWith("area:")) {
      const [st, area] = locationState.replace("area:", "").split("|");
      if (st) params.set("state", st);
      if (area) params.set("area", area);
    }
    if (propertyType) params.set("property_type", propertyType);
    if (bedrooms) params.set("bedrooms", bedrooms);
    if (maxPrice) params.set("max_price", maxPrice);
    navigate(`/properties?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSearch} className="w-full max-w-4xl">
      <div className="inline-flex flex-wrap gap-1 rounded-t-2xl border border-b-0 border-line bg-stone/95 p-1.5 backdrop-blur-md">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setListingType(tab.value)}
            className={cn(
              "rounded-xl px-4 py-1.5 text-xs font-medium transition-colors",
              listingType === tab.value
                ? "bg-ink text-white shadow-xs"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 rounded-b-3xl rounded-tr-3xl border border-line bg-white/95 p-4 shadow-xl backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-5">
        <Combobox
          label="Location"
          options={locationOptions}
          value={locationState}
          onChange={setLocationState}
          placeholder="Ikoyi, Maitama..."
          searchPlaceholder="Search state or area..."
          variant="minimal"
        />
        <Combobox
          label="Property Type"
          options={propertyTypeOptions}
          value={propertyType}
          onChange={setPropertyType}
          placeholder="Any type"
          searchPlaceholder="Search type..."
          variant="minimal"
        />
        <Combobox
          label="Bedrooms"
          options={BED_OPTIONS}
          value={bedrooms}
          onChange={setBedrooms}
          placeholder="Any beds"
          searchPlaceholder="Filter beds..."
          variant="minimal"
        />
        <Combobox
          label="Max Budget (₦)"
          options={PRICE_OPTIONS}
          value={maxPrice}
          onChange={setMaxPrice}
          placeholder="Any budget"
          searchPlaceholder="Search budget..."
          variant="minimal"
        />
        <div className="flex items-end">
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Search size={15} /> Search
          </button>
        </div>
      </div>

      {/* Popular areas & optional Near Me */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleNearMe}
          disabled={locating}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/55 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-black/75 disabled:opacity-60"
        >
          <LocateFixed size={12} /> {locating ? "Finding nearby..." : "Near me"}
        </button>
        <span className="text-[11px] font-medium text-white/80">Popular:</span>
        {popularAreas.slice(0, 5).map((item) => (
          <button
            key={item.area}
            type="button"
            onClick={() =>
              navigate(
                `/properties?listing_type=${encodeURIComponent(listingType)}&state=${encodeURIComponent(item.state)}&area=${encodeURIComponent(item.area)}`,
              )
            }
            className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25"
          >
            {item.area}
          </button>
        ))}
        {nearMeNote && (
          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-ink">
            {nearMeNote}
          </span>
        )}
      </div>
    </form>
  );
}
