import { useMemo, useState } from "react";
import { LocateFixed, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCatalog } from "../../hooks/useCatalog";
import { catalogApi } from "../../lib/api";
import { cn } from "../../lib/format";
import { recordSearchClue, setLocationOverride } from "../../lib/search-clues";
import { Combobox, type ComboboxOption } from "../../components/ui";
import { UnifiedWhereInput } from "./UnifiedWhereInput";

const TABS = [
  { value: "rent", label: "Rent" },
  { value: "buy", label: "Buy" },
  { value: "shortlet", label: "Shortlet" },
  { value: "land", label: "Land" },
];

const SALE_PRICE_OPTIONS: ComboboxOption[] = [
  { value: "25000000", label: "Up to ₦25M" },
  { value: "100000000", label: "Up to ₦100M" },
  { value: "250000000", label: "Up to ₦250M" },
  { value: "500000000", label: "Up to ₦500M" },
  { value: "1000000000", label: "Up to ₦1B+" },
];

const RENT_PRICE_OPTIONS: ComboboxOption[] = [
  { value: "1000000", label: "Up to ₦1M / yr" },
  { value: "3000000", label: "Up to ₦3M / yr" },
  { value: "6000000", label: "Up to ₦6M / yr" },
  { value: "15000000", label: "Up to ₦15M / yr" },
  { value: "30000000", label: "Up to ₦30M+ / yr" },
];

const SHORTLET_PRICE_OPTIONS: ComboboxOption[] = [
  { value: "50000", label: "Up to ₦50k / night" },
  { value: "100000", label: "Up to ₦100k / night" },
  { value: "200000", label: "Up to ₦200k / night" },
  { value: "500000", label: "Up to ₦500k+ / night" },
];

export function HeroSearchBar() {
  const navigate = useNavigate();
  const { catalog } = useCatalog();
  const [listingType, setListingType] = useState("rent");
  const [selectedState, setSelectedState] = useState<string | undefined>(undefined);
  const [selectedArea, setSelectedArea] = useState<string | undefined>(undefined);
  const [selectedGeo, setSelectedGeo] = useState<{
    lat?: number;
    lng?: number;
    radius_km?: number;
    place_label?: string;
  }>({});
  const [propertyType, setPropertyType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [locating, setLocating] = useState(false);
  const [nearMeNote, setNearMeNote] = useState("");
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const popularAreas = catalog.popular_areas ?? [
    { area: "Ikoyi", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Lekki Phase 1", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Victoria Island", city: "Lagos Island & Eti-Osa", state: "Lagos" },
    { area: "Maitama", city: "Abuja Municipal", state: "Abuja (FCT)" },
  ];

  const propertyTypeOptions = useMemo<ComboboxOption[]>(
    () => catalog.property_types.map((p) => ({ value: p.value, label: p.label })),
    [catalog.property_types],
  );

  const priceOptions = useMemo(() => {
    if (listingType === "rent") return RENT_PRICE_OPTIONS;
    if (listingType === "shortlet") return SHORTLET_PRICE_OPTIONS;
    return SALE_PRICE_OPTIONS;
  }, [listingType]);

  const whereSummary =
    selectedGeo.place_label ||
    (selectedArea && selectedState ? `${selectedArea}, ${selectedState}` : selectedArea || selectedState) ||
    "Where in Nigeria?";
  const typeSummary =
    propertyTypeOptions.find((o) => o.value === propertyType)?.label || "Any type";
  const budgetSummary =
    priceOptions.find((o) => o.value === maxPrice)?.label || "Any budget";

  function handleNearMe() {
    if (!navigator.geolocation) {
      setNearMeNote("Location is unavailable in this browser. Pick an area below.");
      return;
    }
    setLocating(true);
    setNearMeNote("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await catalogApi.nearestArea(pos.coords.latitude, pos.coords.longitude);
          if (res.match) {
            setSelectedState(res.match.state);
            setSelectedArea(res.match.area);
            setLocationOverride({ area: res.match.area, state: res.match.state });
            setNearMeNote(`Nearest area: ${res.match.area}, ${res.match.state}`);
          } else {
            setNearMeNote("Could not match a nearby area. Pick one below.");
          }
        } catch {
          setNearMeNote("Could not resolve nearby area right now.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setNearMeNote("Location permission declined. Pick an area below.");
      },
      { timeout: 6000 },
    );
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("listing_type", listingType);
    if (selectedState) params.set("state", selectedState);
    if (selectedArea) params.set("area", selectedArea);
    if (selectedGeo.lat !== undefined && selectedGeo.lng !== undefined) {
      params.set("lat", String(selectedGeo.lat));
      params.set("lng", String(selectedGeo.lng));
      if (selectedGeo.radius_km) params.set("radius_km", String(selectedGeo.radius_km));
      if (selectedGeo.place_label) params.set("place_label", selectedGeo.place_label);
    }
    if (propertyType) params.set("property_type", propertyType);
    if (maxPrice) params.set("max_price", maxPrice);

    recordSearchClue({
      area: selectedArea,
      state: selectedState,
      listing_type: listingType,
      label: selectedGeo.place_label,
    });
    navigate(`/properties?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSearch} className="w-full max-w-5xl">
      {/* Compact mobile summary pill */}
      {!mobileExpanded && (
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-white py-2.5 pr-2.5 pl-4 shadow-lg sm:hidden">
          <button
            type="button"
            onClick={() => setMobileExpanded(true)}
            className="min-w-0 flex-1 text-left"
          >
            <span className="block truncate text-sm font-semibold text-ink">{whereSummary}</span>
            <span className="block truncate text-xs text-ink-muted">
              {TABS.find((t) => t.value === listingType)?.label} · {typeSummary} · {budgetSummary}
            </span>
          </button>
          <button
            type="submit"
            aria-label="Search properties"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-hover"
          >
            <Search size={17} />
          </button>
        </div>
      )}

      {/* Unified desktop + expanded mobile search surface */}
      <div
        className={cn(
          "overflow-visible rounded-2xl border border-line bg-white shadow-xl",
          mobileExpanded ? "block" : "hidden sm:block",
        )}
      >
        {/* Top segmented bar */}
        <div className="flex items-center justify-between border-b border-line bg-stone/70 px-4 py-2.5 rounded-t-2xl">
          <div className="inline-flex flex-wrap items-center gap-1" role="tablist" aria-label="Listing category">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={listingType === tab.value}
                onClick={() => {
                  setListingType(tab.value);
                  setMaxPrice("");
                }}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  listingType === tab.value
                    ? "bg-brand text-white shadow-xs"
                    : "text-ink-muted hover:bg-white hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMobileExpanded(false)}
            aria-label="Collapse search bar"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-muted hover:text-ink sm:hidden"
          >
            <X size={15} />
          </button>
        </div>

        {/* Aligned fields row */}
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end lg:gap-0 lg:divide-x lg:divide-line lg:p-3">
          <div className="lg:col-span-5 lg:pr-3">
            <span className="mb-1.5 block text-xs font-medium text-ink-muted">
              Location
            </span>
            <UnifiedWhereInput
              state={selectedState}
              area={selectedArea}
              placeLabel={selectedGeo.place_label}
              onSelect={(loc) => {
                setSelectedState(loc.state);
                setSelectedArea(loc.area);
                setSelectedGeo({
                  lat: loc.lat,
                  lng: loc.lng,
                  radius_km: loc.radius_km,
                  place_label: loc.place_label,
                });
              }}
            />
          </div>

          <div className="lg:col-span-3 lg:px-3">
            <Combobox
              label="Property type"
              options={propertyTypeOptions}
              value={propertyType}
              onChange={setPropertyType}
              placeholder="Any type"
              searchPlaceholder="Search type..."
              variant="minimal"
            />
          </div>

          <div className="lg:col-span-2 lg:px-3">
            <Combobox
              label="Max budget (₦)"
              options={priceOptions}
              value={maxPrice}
              onChange={setMaxPrice}
              placeholder="Any budget"
              searchPlaceholder="Search budget..."
              variant="minimal"
            />
          </div>

          <div className="lg:col-span-2 lg:pl-3">
            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              <Search size={15} /> Search
            </button>
          </div>
        </div>
      </div>

      {/* High-contrast quick area controls */}
      <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible sm:pb-0">
        <button
          type="button"
          onClick={handleNearMe}
          disabled={locating}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-ink/85 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-ink disabled:opacity-60"
        >
          <LocateFixed size={13} /> {locating ? "Finding nearby..." : "Near me"}
        </button>
        <span className="shrink-0 text-xs font-medium text-white/90">Popular:</span>
        {popularAreas.slice(0, 5).map((item) => (
          <button
            key={item.area}
            type="button"
            onClick={() => {
              recordSearchClue({
                area: item.area,
                state: item.state,
                listing_type: listingType,
              });
              navigate(
                `/properties?listing_type=${encodeURIComponent(listingType)}&state=${encodeURIComponent(item.state)}&area=${encodeURIComponent(item.area)}`,
              );
            }}
            className="shrink-0 rounded-lg border border-white/25 bg-black/55 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-black/75"
          >
            {item.area}
          </button>
        ))}
        {nearMeNote && (
          <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-ink shadow-xs">
            {nearMeNote}
          </span>
        )}
      </div>
    </form>
  );
}
