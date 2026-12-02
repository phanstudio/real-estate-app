import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, LocateFixed, MapPin, Navigation, Search, Sparkles, X } from "lucide-react";
import { Combobox, type ComboboxOption } from "../../components/ui";
import { useCatalog } from "../../hooks/useCatalog";
import { catalogApi, type PlaceSuggestion } from "../../lib/api";
import { cn } from "../../lib/format";
import type { PropertyPayload } from "../../types";

interface PropertyLocationPickerProps {
  form: PropertyPayload;
  onUpdate: (patch: Partial<PropertyPayload>) => void;
}

const NIGERIA_CENTER: [number, number] = [9.0765, 7.3986];

function createPinIcon() {
  return L.divIcon({
    className: "jajarent-draft-pin",
    html: `<div style="width:28px;height:28px;border-radius:999px;background:#023A2F;border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,0.32);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:999px;background:#FE9A4E;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function PropertyLocationPicker({ form, onUpdate }: PropertyLocationPickerProps) {
  const { catalog } = useCatalog();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  const [areaOpen, setAreaOpen] = useState(false);
  const [remoteAreaSuggestions, setRemoteAreaSuggestions] = useState<PlaceSuggestion[]>([]);
  const [cityOpen, setCityOpen] = useState(false);

  const [locatingGps, setLocatingGps] = useState(false);
  const [locatingAddress, setLocatingAddress] = useState(false);
  const [reversingPin, setReversingPin] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [mapUnavailable, setMapUnavailable] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const searchDropdownRef = useRef<HTMLDivElement | null>(null);
  const [searchCoords, setSearchCoords] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 0, left: 0, width: 320 });

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const fromMapInteractionRef = useRef(false);
  const userZoomedRef = useRef(false);
  const programmaticMoveRef = useRef(false);
  const pendingTargetZoomRef = useRef<number | null>(null);
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  const canonicalizeState = useCallback(
    (rawState?: string | null): string => {
      const s = (rawState ?? "").trim();
      if (!s || s.toLowerCase() === "nigeria") return "";
      const low = s.toLowerCase();
      const match = catalog.locations.find(
        (loc) =>
          loc.state.toLowerCase() === low ||
          loc.state.toLowerCase() === low.replace(/\s+state$/i, "").trim(),
      );
      if (match) return match.state;
      if (low === "abuja" || low === "fct" || low === "federal capital territory") {
        return "Abuja (FCT)";
      }
      return s;
    },
    [catalog.locations],
  );

  const stateOptions = useMemo<ComboboxOption[]>(
    () => catalog.locations.map((s) => ({ value: s.state, label: s.state })),
    [catalog.locations],
  );

  const stateCities = useMemo<string[]>(() => {
    const st = catalog.locations.find(
      (s) => s.state.toLowerCase() === form.state.trim().toLowerCase(),
    );
    return (st?.cities ?? []).map((c) => c.city).filter(Boolean);
  }, [catalog.locations, form.state]);

  const filteredCitySuggestions = useMemo(() => {
    const q = form.city.trim().toLowerCase();
    if (!q) return stateCities.slice(0, 8);
    return stateCities.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [form.city, stateCities]);

  const localStateAreas = useMemo<Array<{ area: string; city: string }>>(() => {
    const st = catalog.locations.find(
      (s) => s.state.toLowerCase() === form.state.trim().toLowerCase(),
    );
    if (!st) return [];
    const out: Array<{ area: string; city: string }> = [];
    const seen = new Set<string>();
    for (const ct of st.cities) {
      if (form.city.trim() && ct.city.toLowerCase() !== form.city.trim().toLowerCase()) {
        continue;
      }
      for (const a of ct.areas) {
        if (!seen.has(a.toLowerCase())) {
          seen.add(a.toLowerCase());
          out.push({ area: a, city: ct.city });
        }
      }
    }
    if (out.length === 0 && form.city.trim()) {
      for (const ct of st.cities) {
        for (const a of ct.areas) {
          if (!seen.has(a.toLowerCase())) {
            seen.add(a.toLowerCase());
            out.push({ area: a, city: ct.city });
          }
        }
      }
    }
    return out;
  }, [catalog.locations, form.city, form.state]);

  const filteredLocalAreas = useMemo(() => {
    const q = form.area.trim().toLowerCase();
    if (!q) return localStateAreas.slice(0, 10);
    return localStateAreas.filter((item) => item.area.toLowerCase().includes(q)).slice(0, 10);
  }, [form.area, localStateAreas]);

  // Position & outside-click listener for primary all-Nigeria search dropdown
  useEffect(() => {
    if (!searchOpen) return;

    function updatePosition() {
      const el = searchContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const width = Math.min(Math.max(rect.width, 300), window.innerWidth - 24);
      const left = Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - width - 12));
      setSearchCoords({ top: rect.bottom + 6, left, width });
    }

    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        searchContainerRef.current?.contains(target) ||
        searchDropdownRef.current?.contains(target)
      ) {
        return;
      }
      setSearchOpen(false);
    }

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSearchOpen(false);
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [searchOpen]);

  // Debounced all-Nigeria place search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen) return;
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      setSearching(true);
      catalogApi
        .searchPlaces(q, 8)
        .then((res) => {
          if (active) setSearchResults(res.places);
        })
        .catch(() => { })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  // Debounced state-scoped area autocomplete
  useEffect(() => {
    const q = form.area.trim();
    if (!areaOpen || q.length < 2) {
      setRemoteAreaSuggestions([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      catalogApi
        .searchPlaces(q, 6, form.state || undefined)
        .then((res) => {
          if (active) setRemoteAreaSuggestions(res.places);
        })
        .catch(() => { });
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [areaOpen, form.area, form.state]);

  // Initialize Leaflet map ONCE on mount
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const hasInitialCoords =
      typeof form.latitude === "number" && typeof form.longitude === "number";
    const initialCenter: [number, number] = hasInitialCoords
      ? [form.latitude as number, form.longitude as number]
      : NIGERIA_CENTER;
    const initialZoom = hasInitialCoords ? 11 : 6;

    const provider = (import.meta.env.VITE_MAP_PROVIDER ?? "osm").toLowerCase();
    const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
    const useMapbox = provider === "mapbox" && Boolean(mapboxToken);

    const tileUrl = useMapbox
      ? `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`
      : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attribution = useMapbox
      ? "&copy; Mapbox &copy; OpenStreetMap"
      : "&copy; OpenStreetMap contributors";

    const map = L.map(container, {
      center: initialCenter,
      zoom: initialZoom,
      scrollWheelZoom: true,
      wheelDebounceTime: 40,
      wheelPxPerZoomLevel: 60,
    });
    mapRef.current = map;

    let tileErrors = 0;
    const tiles = L.tileLayer(tileUrl, { attribution, maxZoom: 18 });
    tiles.on("tileerror", () => {
      tileErrors += 1;
      if (tileErrors >= 4) {
        setMapUnavailable(true);
      }
    });
    tiles.addTo(map);

    map.on("zoomstart", () => {
      if (!programmaticMoveRef.current) {
        userZoomedRef.current = true;
      }
    });

    map.on("click", (evt: L.LeafletMouseEvent) => {
      const lat = Number(evt.latlng.lat.toFixed(6));
      const lng = Number(evt.latlng.lng.toFixed(6));
      fromMapInteractionRef.current = true;
      onUpdateRef.current({ latitude: lat, longitude: lng });
    });

    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync marker position & view when coordinates update
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const hasCoords = typeof form.latitude === "number" && typeof form.longitude === "number";
    if (!hasCoords) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const lat = form.latitude as number;
    const lng = form.longitude as number;

    if (!markerRef.current) {
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(),
        draggable: true,
      }).addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        fromMapInteractionRef.current = true;
        onUpdateRef.current({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }

    if (fromMapInteractionRef.current) {
      fromMapInteractionRef.current = false;
      pendingTargetZoomRef.current = null;
      return;
    }

    const requestedZoom = pendingTargetZoomRef.current;
    pendingTargetZoomRef.current = null;

    if (!userZoomedRef.current && map.getZoom() <= 7 && requestedZoom !== null) {
      programmaticMoveRef.current = true;
      map.setView([lat, lng], requestedZoom, { animate: true });
      programmaticMoveRef.current = false;
    } else {
      map.panTo([lat, lng], { animate: true });
    }
  }, [form.latitude, form.longitude]);

  function applyPlaceSuggestion(item: PlaceSuggestion) {
    const nextState = canonicalizeState(item.state) || form.state;
    const nextArea =
      item.level === "state" ? "" : (item.area || item.name || "").trim();
    const nextCity =
      (item.city || "").trim() ||
      (item.level !== "state" ? nextArea : "") ||
      "";
    pendingTargetZoomRef.current = item.level === "state" ? 8 : 10;
    const patch: Partial<PropertyPayload> = {
      state: nextState,
      city: nextCity,
      area: nextArea,
      latitude: typeof item.latitude === "number" ? item.latitude : null,
      longitude: typeof item.longitude === "number" ? item.longitude : null,
    };
    if (item.address && !form.address.trim()) {
      patch.address = item.address;
    } else if (item.address && item.level === "place") {
      patch.address = item.address;
    }
    onUpdate(patch);
    setSearchQuery(item.label);
    setSearchOpen(false);
    setStatusNote(`Selected ${item.label}`);
  }

  async function applyCoordinatesAndReverse(lat: number, lng: number, fillAll: boolean) {
    pendingTargetZoomRef.current = 10;
    try {
      const res = await catalogApi.reverseGeocode(lat, lng);
      if (res.place) {
        const p = res.place;
        const canonState = canonicalizeState(p.state);
        const patch: Partial<PropertyPayload> = {
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        };
        if (canonState && (fillAll || !form.state.trim())) {
          patch.state = canonState;
        }
        if (p.area && (fillAll || !form.area.trim())) {
          patch.area = p.area;
        }
        if ((p.city || p.area) && (fillAll || !form.city.trim())) {
          patch.city = p.city || p.area || "";
        }
        if (p.address && (fillAll || !form.address.trim())) {
          patch.address = p.address;
        }
        onUpdate(patch);
        setSearchQuery(p.label);
        setStatusNote(`Pinned location: ${p.label}`);
        return;
      }
      const near = await catalogApi.nearestArea(lat, lng);
      if (near.match) {
        onUpdate({
          state: fillAll || !form.state.trim() ? near.match.state : form.state,
          city: fillAll || !form.city.trim() ? near.match.city : form.city,
          area: fillAll || !form.area.trim() ? near.match.area : form.area,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        });
        setStatusNote(`Pinned near ${near.match.area}, ${near.match.state}`);
      }
    } catch {
      onUpdate({
        latitude: Number(lat.toFixed(6)),
        longitude: Number(lng.toFixed(6)),
      });
      setStatusNote("Coordinates pinned.");
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setStatusNote("Geolocation is unavailable in this browser.");
      return;
    }
    setLocatingGps(true);
    setStatusNote("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await applyCoordinatesAndReverse(pos.coords.latitude, pos.coords.longitude, true);
          setSearchOpen(false);
        } finally {
          setLocatingGps(false);
        }
      },
      () => {
        setLocatingGps(false);
        setStatusNote("Location permission declined. Search or click the map to pin.");
      },
      { timeout: 7000 },
    );
  }

  async function handleLocateAddressOnMap() {
    const queryParts = [form.address, form.area, form.city, form.state]
      .map((s) => s.trim())
      .filter(Boolean);
    if (queryParts.length === 0) {
      setStatusNote("Enter a street address, area, or state first.");
      return;
    }
    setLocatingAddress(true);
    setStatusNote("");
    try {
      const res = await catalogApi.searchPlaces(
        queryParts.join(", "),
        1,
        form.state.trim() || undefined,
      );
      const top = res.places[0];
      if (top && typeof top.latitude === "number" && typeof top.longitude === "number") {
        pendingTargetZoomRef.current = 10;
        onUpdate({
          latitude: top.latitude,
          longitude: top.longitude,
          state: form.state.trim() || canonicalizeState(top.state),
        });
        setStatusNote(`Map pinned to ${top.label}`);
      } else {
        setStatusNote("Could not auto-locate street - click directly on the map to drop the pin.");
      }
    } catch {
      setStatusNote("Could not resolve street right now - click the map to drop a pin.");
    } finally {
      setLocatingAddress(false);
    }
  }

  async function handleFillDetailsFromPin() {
    if (typeof form.latitude !== "number" || typeof form.longitude !== "number") return;
    setReversingPin(true);
    try {
      await applyCoordinatesAndReverse(form.latitude, form.longitude, true);
    } finally {
      setReversingPin(false);
    }
  }

  const defaultPopularPlaces = useMemo(() => {
    const fromCatalog = (catalog.searchable_locations ?? []).slice(0, 6);
    return fromCatalog.map<PlaceSuggestion>((loc) => ({
      label: loc.label,
      name: loc.area || loc.state,
      level: loc.type,
      area: loc.area ?? null,
      city: loc.city ?? null,
      state: loc.state,
      count: loc.count,
      source: "local",
    }));
  }, [catalog.searchable_locations]);

  const isTypingSearch = searchQuery.trim().length >= 2;

  return (
    <div className="space-y-4">
      {/* Primary All-Nigeria Search Box */}
      <div ref={searchContainerRef} className="space-y-1.5">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Search Any Nigerian Location
        </span>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 transition-colors focus-within:border-ink">
          <Search size={14} className="shrink-0 text-ink-faint" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchOpen && searchResults.length > 0) {
                e.preventDefault();
                applyPlaceSuggestion(searchResults[0]);
              }
            }}
            placeholder="Search any Nigerian street, estate, area, LGA, or state..."
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear location search"
              onClick={() => {
                setSearchQuery("");
                setSearchResults([]);
              }}
              className="rounded-full p-1 text-ink-faint hover:bg-stone hover:text-ink"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {searchOpen &&
        createPortal(
          <div
            ref={searchDropdownRef}
            style={{
              position: "fixed",
              top: searchCoords.top,
              left: searchCoords.left,
              width: searchCoords.width,
              zIndex: 9999,
            }}
            className="overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locatingGps}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-stone"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-stone text-ink">
                <LocateFixed size={13} />
              </span>
              <div>
                <p className="font-semibold">
                  {locatingGps ? "Detecting current location..." : "Use my current location"}
                </p>
                <p className="text-[11px] text-ink-muted">
                  Auto-fill state, area, and map pin via GPS
                </p>
              </div>
            </button>

            <div className="mt-1 border-t border-line pt-1.5">
              <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
                {isTypingSearch
                  ? searching
                    ? "Searching across Nigeria..."
                    : "Matching Places"
                  : "Quick Locations"}
              </p>
              <div className="max-h-60 overflow-y-auto">
                {isTypingSearch ? (
                  searchResults.length > 0 ? (
                    searchResults.map((item) => (
                      <button
                        key={`${item.source}-${item.label}`}
                        type="button"
                        onClick={() => applyPlaceSuggestion(item)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-stone"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <MapPin size={13} className="shrink-0 text-ink-muted" />
                          <span className="min-w-0">
                            <strong className="block truncate font-medium text-ink">
                              {item.label}
                            </strong>
                            <span className="block text-[11px] text-ink-faint capitalize">
                              {item.level}
                              {item.city && item.city !== item.name ? ` · ${item.city}` : ""}
                            </span>
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded-full bg-stone px-2 py-0.5 text-[10px] font-medium uppercase text-ink-muted">
                            {item.level}
                          </span>
                          {typeof item.latitude === "number" && (
                            <Crosshair size={12} className="text-emerald-700" />
                          )}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-xs text-ink-muted">
                      {searching
                        ? "Searching states, LGAs, estates & streets..."
                        : "No matches yet - keep typing or enter custom fields below."}
                    </p>
                  )
                ) : (
                  defaultPopularPlaces.map((item) => (
                    <button
                      key={`${item.level}-${item.label}`}
                      type="button"
                      onClick={() => applyPlaceSuggestion(item)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-stone"
                    >
                      <span className="flex items-center gap-2">
                        <MapPin size={13} className="shrink-0 text-ink-muted" />
                        <span className="font-medium text-ink">{item.label}</span>
                      </span>
                      <span className="rounded-full bg-stone px-2 py-0.5 text-[10px] uppercase text-ink-muted">
                        {item.level}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Structured Editable Fields (All 36+FCT States + Custom City/Area) */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Combobox
          label="State"
          options={stateOptions}
          value={form.state}
          onChange={(v) => {
            onUpdate({
              state: v,
              city: "",
              area: "",
              latitude: null,
              longitude: null,
            });
            if (v) {
              catalogApi
                .searchPlaces(v, 1, v)
                .then((res) => {
                  const st = res.places[0];
                  if (st && typeof st.latitude === "number" && typeof st.longitude === "number") {
                    pendingTargetZoomRef.current = 8;
                    onUpdateRef.current({ latitude: st.latitude, longitude: st.longitude });
                  }
                })
                .catch(() => { });
            }
          }}
          placeholder="Select Nigerian state..."
          searchPlaceholder="Search all 36 states & FCT..."
        />

        {/* Freeform City / LGA with suggestions */}
        <div className="relative flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink">City / LGA</span>
          <input
            type="text"
            value={form.city}
            onFocus={() => setCityOpen(true)}
            onBlur={() => window.setTimeout(() => setCityOpen(false), 160)}
            onChange={(e) => {
              onUpdate({ city: e.target.value });
              setCityOpen(true);
            }}
            placeholder={form.state ? `Type city or LGA in ${form.state}...` : "Type city or LGA..."}
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
          {cityOpen && filteredCitySuggestions.length > 0 && (
            <div className="absolute top-full left-0 z-30 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-lg">
              {filteredCitySuggestions.map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onUpdate({ city: ct });
                    setCityOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-ink hover:bg-stone"
                >
                  <span>{ct}</span>
                  <span className="text-[10px] text-ink-faint">City/LGA</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Freeform Neighborhood / Estate / Area with local + remote suggestions */}
      <div className="relative space-y-1.5">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Neighborhood / Estate / Area
        </span>
        <input
          type="text"
          value={form.area}
          onFocus={() => setAreaOpen(true)}
          onBlur={() => window.setTimeout(() => setAreaOpen(false), 160)}
          onChange={(e) => {
            onUpdate({ area: e.target.value });
            setAreaOpen(true);
          }}
          placeholder="Type any neighborhood, estate, or district (e.g. Osapa London, Ewet Housing Estate)"
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
        />
        {areaOpen && (filteredLocalAreas.length > 0 || remoteAreaSuggestions.length > 0) && (
          <div className="absolute top-full left-0 z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-lg">
            {filteredLocalAreas.map((item) => (
              <button
                key={`local-${item.city}-${item.area}`}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onUpdate({
                    area: item.area,
                    city: form.city.trim() || item.city,
                  });
                  catalogApi
                    .searchPlaces(item.area, 1, form.state || undefined)
                    .then((res) => {
                      const match = res.places[0];
                      if (
                        match &&
                        typeof match.latitude === "number" &&
                        typeof match.longitude === "number"
                      ) {
                        pendingTargetZoomRef.current = 10;
                        onUpdateRef.current({
                          latitude: match.latitude,
                          longitude: match.longitude,
                        });
                      }
                    })
                    .catch(() => { });
                  setAreaOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-ink hover:bg-stone"
              >
                <span className="font-medium">{item.area}</span>
                <span className="text-[11px] text-ink-faint">{item.city}</span>
              </button>
            ))}
            {remoteAreaSuggestions
              .filter(
                (r) =>
                  !filteredLocalAreas.some(
                    (l) => l.area.toLowerCase() === (r.area || r.name).toLowerCase(),
                  ),
              )
              .map((item) => (
                <button
                  key={`remote-${item.source}-${item.label}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pendingTargetZoomRef.current = 10;
                    onUpdate({
                      area: item.area || item.name,
                      city: form.city.trim() || item.city || item.area || item.name,
                      state: form.state.trim() || canonicalizeState(item.state),
                      latitude: typeof item.latitude === "number" ? item.latitude : form.latitude,
                      longitude:
                        typeof item.longitude === "number" ? item.longitude : form.longitude,
                    });
                    setAreaOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-ink hover:bg-stone"
                >
                  <span className="truncate font-medium">{item.label}</span>
                  <span className="shrink-0 rounded-full bg-stone px-2 py-0.5 text-[10px] text-ink-muted">
                    {item.level}
                  </span>
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Street Address + Locate on Map */}
      <div className="space-y-1.5">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Street Address
        </span>
        <div className="flex gap-2">
          <input
            type="text"
            value={form.address}
            onChange={(e) => onUpdate({ address: e.target.value })}
            placeholder="e.g. 18 Bourdillon Crescent, Old Ikoyi"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none"
          />
          <button
            type="button"
            onClick={handleLocateAddressOnMap}
            disabled={locatingAddress}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-stone px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-stone/80 disabled:opacity-60"
          >
            <Navigation size={13} />
            {locatingAddress ? "Locating..." : "Locate on map"}
          </button>
        </div>
      </div>

      {/* Interactive Mini Leaflet Map Pin Picker */}
      <div className="space-y-2 rounded-2xl border border-line bg-stone/40 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-medium text-ink-muted">
            Scroll or pinch to zoom · Click map or drag pin to adjust coordinates
          </span>
          {typeof form.latitude === "number" && typeof form.longitude === "number" && (
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink shadow-xs">
              {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}
            </span>
          )}
        </div>

        {!mapUnavailable ? (
          <div
            ref={mapContainerRef}
            className="h-52 w-full touch-none overflow-hidden rounded-xl border border-line bg-stone"
          />
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-line bg-white px-3.5 py-3 text-xs text-ink-muted">
            <span>Map preview unavailable offline - coordinates are still saved with your draft.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-2">
            {typeof form.latitude === "number" && typeof form.longitude === "number" && (
              <>
                <button
                  type="button"
                  onClick={handleFillDetailsFromPin}
                  disabled={reversingPin}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-stone",
                  )}
                >
                  <Sparkles size={11} />
                  {reversingPin ? "Resolving pin..." : "Fill details from pin"}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ latitude: null, longitude: null })}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink"
                >
                  <X size={11} /> Clear pin
                </button>
              </>
            )}
          </div>
          {statusNote && <span className="text-[11px] text-ink-muted">{statusNote}</span>}
        </div>
      </div>
    </div>
  );
}
