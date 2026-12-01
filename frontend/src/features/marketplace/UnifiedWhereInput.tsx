import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, LocateFixed, MapPin, Search, X } from "lucide-react";
import { useCatalog } from "../../hooks/useCatalog";
import { catalogApi } from "../../lib/api";
import { cn } from "../../lib/format";
import { getRecentSearchClues, setLocationOverride } from "../../lib/search-clues";
import type { AreaSuggestion, SearchableLocation } from "../../types";

interface UnifiedWhereInputProps {
  state?: string;
  area?: string;
  placeholder?: string;
  compact?: boolean;
  onSelect: (loc: { state?: string; area?: string }) => void;
  onClear?: () => void;
  className?: string;
}

export function UnifiedWhereInput({
  state,
  area,
  placeholder = "Search area or state (Ikoyi, Maitama, Lagos...)",
  compact = false,
  onSelect,
  onClear,
  className,
}: UnifiedWhereInputProps) {
  const { catalog } = useCatalog();
  const displayValue = area && state ? `${area}, ${state}` : area || state || "";
  const [query, setQuery] = useState(displayValue);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoNote, setGeoNote] = useState("");
  const [fuzzySuggestions, setFuzzySuggestions] = useState<AreaSuggestion[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(displayValue);
  }, [displayValue]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const allDestinations = useMemo<SearchableLocation[]>(() => {
    if (catalog.searchable_locations && catalog.searchable_locations.length > 0) {
      return catalog.searchable_locations;
    }
    const fallback: SearchableLocation[] = [];
    for (const st of catalog.locations) {
      fallback.push({ type: "state", label: st.state, state: st.state, count: 0 });
      for (const ct of st.cities) {
        for (const a of ct.areas) {
          fallback.push({
            type: "area",
            label: `${a}, ${st.state}`,
            area: a,
            city: ct.city,
            state: st.state,
            count: 0,
          });
        }
      }
    }
    return fallback;
  }, [catalog.locations, catalog.searchable_locations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q === displayValue.toLowerCase()) {
      // Prioritize destinations with live inventory
      const withInventory = allDestinations.filter((d) => d.count > 0);
      return (withInventory.length > 0 ? withInventory : allDestinations).slice(0, 8);
    }
    return allDestinations
      .filter(
        (d) =>
          d.label.toLowerCase().includes(q) ||
          (d.city && d.city.toLowerCase().includes(q)) ||
          d.state.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [allDestinations, displayValue, query]);

  useEffect(() => {
    const q = query.trim();
    if (!open || !q || q === displayValue || filtered.length > 0) {
      setFuzzySuggestions([]);
      return;
    }
    let active = true;
    catalogApi
      .suggestAreas(q, 4)
      .then((res) => {
        if (active) setFuzzySuggestions(res.suggestions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [displayValue, filtered.length, open, query]);

  const recentClues = open ? getRecentSearchClues() : [];

  function handleNearMe() {
    if (!navigator.geolocation) {
      setGeoNote("Geolocation unavailable in this browser.");
      return;
    }
    setLocating(true);
    setGeoNote("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await catalogApi.nearestArea(pos.coords.latitude, pos.coords.longitude);
          if (res.match) {
            setLocationOverride({ area: res.match.area, state: res.match.state });
            onSelect({ area: res.match.area, state: res.match.state });
            setOpen(false);
          } else {
            setGeoNote("No nearby listed area found.");
          }
        } catch {
          setGeoNote("Unable to detect nearest area.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setGeoNote("Location permission declined.");
      },
      { timeout: 6000 },
    );
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "flex items-center gap-2 rounded-full border border-line bg-white transition-colors focus-within:border-ink",
          compact ? "h-10 px-3.5" : "h-11 px-4",
        )}
      >
        <Search size={14} className="shrink-0 text-ink-faint" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered.length > 0 && open) {
              e.preventDefault();
              const top = filtered[0];
              onSelect({ state: top.state, area: top.area ?? undefined });
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full bg-transparent text-xs font-medium text-ink outline-none placeholder:font-normal placeholder:text-ink-faint sm:text-sm"
        />
        {(query || area || state) && (
          <button
            type="button"
            aria-label="Clear location"
            onClick={() => {
              setQuery("");
              onClear?.();
              onSelect({ state: undefined, area: undefined });
            }}
            className="rounded-full p-1 text-ink-faint hover:bg-stone hover:text-ink"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-full min-w-[290px] overflow-hidden rounded-3xl border border-line bg-white p-2 shadow-xl">
          <button
            type="button"
            onClick={handleNearMe}
            disabled={locating}
            className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-stone"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-stone text-ink">
              <LocateFixed size={14} />
            </span>
            <div>
              <p className="font-semibold">{locating ? "Finding nearby..." : "Near me"}</p>
              <p className="text-[11px] text-ink-muted">
                {geoNote || "Use your current location to match the closest area"}
              </p>
            </div>
          </button>

          {recentClues.length > 0 && (!query || query === displayValue) && (
            <div className="mt-1 border-t border-line pt-2">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
                Recent Searches
              </p>
              <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                {recentClues.slice(0, 4).map((clue) => (
                  <button
                    key={`${clue.label}-${clue.timestamp}`}
                    type="button"
                    onClick={() => {
                      onSelect({ state: clue.state, area: clue.area });
                      setOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-stone/60 px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-stone"
                  >
                    <Clock size={10} /> {clue.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-1 border-t border-line pt-2">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
              {filtered.length > 0 ? "Destinations" : "Closest Listed Areas"}
            </p>
            <div className="max-h-60 overflow-y-auto">
              {filtered.length > 0 ? (
                filtered.map((item) => (
                  <button
                    key={`${item.type}-${item.label}`}
                    type="button"
                    onClick={() => {
                      onSelect({
                        state: item.state,
                        area: item.area ?? undefined,
                      });
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs transition-colors hover:bg-stone"
                  >
                    <span className="flex items-center gap-2.5">
                      <MapPin size={14} className="shrink-0 text-ink-muted" />
                      <span>
                        <strong className="font-medium text-ink">{item.label}</strong>
                        {item.city && (
                          <span className="block text-[11px] text-ink-faint">{item.city}</span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-stone px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                      {item.count} {item.count === 1 ? "listing" : "listings"}
                    </span>
                  </button>
                ))
              ) : fuzzySuggestions.length > 0 ? (
                fuzzySuggestions.map((s) => (
                  <button
                    key={`${s.state}-${s.area}`}
                    type="button"
                    onClick={() => {
                      onSelect({ state: s.state, area: s.area });
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs transition-colors hover:bg-stone"
                  >
                    <span className="flex items-center gap-2.5">
                      <MapPin size={14} className="shrink-0 text-amber-700" />
                      <span>
                        <strong className="font-medium text-ink">
                          {s.area}, {s.state}
                        </strong>
                        <span className="block text-[11px] text-ink-faint">{s.city}</span>
                      </span>
                    </span>
                  </button>
                ))
              ) : (
                <p className="px-3 py-3 text-xs text-ink-muted">
                  No matching Nigerian locations found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
