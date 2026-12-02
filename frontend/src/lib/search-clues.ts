export interface SearchClue {
  area?: string;
  state?: string;
  listing_type?: string;
  label: string;
  timestamp: number;
}

export interface LocationOverride {
  area?: string;
  state?: string;
}

const CLUES_KEY = "jajarent.search_clues";
const OVERRIDE_KEY = "jajarent.location_override";
const MAX_CLUES = 6;

export function getRecentSearchClues(): SearchClue[] {
  try {
    const raw = localStorage.getItem(CLUES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SearchClue[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordSearchClue(clue: {
  area?: string;
  state?: string;
  listing_type?: string;
  label?: string;
}): void {
  const area = clue.area?.trim() || undefined;
  const state = clue.state?.trim() || undefined;
  const listing_type = clue.listing_type?.trim() || undefined;
  if (!area && !state) return;

  const label = clue.label?.trim() || (area && state ? `${area}, ${state}` : area || state || "");
  if (!label) return;

  try {
    const existing = getRecentSearchClues().filter(
      (item) => !(item.area === area && item.state === state && item.listing_type === listing_type),
    );
    const next: SearchClue[] = [
      { area, state, listing_type, label, timestamp: Date.now() },
      ...existing,
    ].slice(0, MAX_CLUES);
    localStorage.setItem(CLUES_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
}

export function getLocationOverride(): LocationOverride | null {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocationOverride;
  } catch {
    return null;
  }
}

export function setLocationOverride(loc: LocationOverride | null): void {
  try {
    if (!loc || (!loc.area && !loc.state)) {
      localStorage.removeItem(OVERRIDE_KEY);
      return;
    }
    localStorage.setItem(OVERRIDE_KEY, JSON.stringify(loc));
  } catch {
    /* ignore */
  }
}

export function getPrimaryLocationHint(): {
  recent_area?: string;
  recent_state?: string;
  recent_listing_type?: string;
} {
  const override = getLocationOverride();
  if (override && (override.area || override.state)) {
    return {
      recent_area: override.area,
      recent_state: override.state,
    };
  }
  const recent = getRecentSearchClues()[0];
  if (recent) {
    return {
      recent_area: recent.area,
      recent_state: recent.state,
      recent_listing_type: recent.listing_type,
    };
  }
  return {};
}
