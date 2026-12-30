import type { Property } from "../types";

const CACHE_PREFIX = "jajarent.dotnet.cache.listings:";
const DEFAULT_KEY = "latest";

interface CachedEntry<T> {
  data: T;
  cachedAt: string;
}

export function writeListingsCache<T>(key: string, data: T): void {
  try {
    const payload: CachedEntry<T> = {
      data,
      cachedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${CACHE_PREFIX}${key || DEFAULT_KEY}`, JSON.stringify(payload));
  } catch {
    /* ignore quota errors */
  }
}

export function readListingsCache<T>(key: string): CachedEntry<T> | null {
  try {
    const raw =
      localStorage.getItem(`${CACHE_PREFIX}${key || DEFAULT_KEY}`) ??
      localStorage.getItem(`${CACHE_PREFIX}${DEFAULT_KEY}`);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CachedEntry<T>;
    if (Date.now() - Date.parse(entry.cachedAt) > 120000) return null;
    return entry;
  } catch {
    return null;
  }
}

export function cachePropertiesSnapshot(key: string, items: Property[]): void {
  if (items.length > 0) {
    writeListingsCache(key, items);
    writeListingsCache(DEFAULT_KEY, items);
  }
}
