import { resolveMediaUrl } from "./api";
import type { Property, PropertyPhoto } from "../types";

export const PHOTO_SECTIONS = [
  "Exterior",
  "Living Room",
  "Kitchen",
  "Dining Area",
  "Primary Bedroom",
  "Bedroom",
  "Bathroom",
  "Balcony & Terrace",
  "Pool & Outdoor",
  "Workspace",
  "Reception & Lobby",
  "Conference Room",
  "Compound & Parking",
  "Site & Surroundings",
  "Floor Plan",
  "Other",
] as const;

export function normalizePropertyGallery(
  gallery?: PropertyPhoto[] | null,
  images?: string[] | null,
): PropertyPhoto[] {
  if (gallery && gallery.length > 0) {
    return gallery
      .filter((item) => Boolean(item?.url))
      .map((item) => ({
        url: item.url,
        thumbnail_url: item.thumbnail_url || item.url,
        section: item.section?.trim() || "Other",
        caption: item.caption?.trim() || "",
      }));
  }
  return (images ?? [])
    .filter(Boolean)
    .map((url, idx) => ({
      url,
      thumbnail_url: url,
      section: idx === 0 ? "Exterior" : "Interior",
      caption: "",
    }));
}

export function optimizeExternalImageUrl(url: string, variant: "thumb" | "main"): string {
  if (!url) return "";
  if (url.includes("images.unsplash.com")) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fm", "webp");
      parsed.searchParams.set("fit", "crop");
      parsed.searchParams.set("w", variant === "thumb" ? "640" : "1600");
      parsed.searchParams.set("q", variant === "thumb" ? "75" : "82");
      return parsed.toString();
    } catch {
      return url;
    }
  }
  return url;
}

export function getPhotoThumbUrl(photo?: PropertyPhoto | string | null): string {
  if (!photo) return "";
  const raw = typeof photo === "string" ? photo : photo.thumbnail_url || photo.url;
  return optimizeExternalImageUrl(resolveMediaUrl(raw), "thumb");
}

export function getPhotoMainUrl(photo?: PropertyPhoto | string | null): string {
  if (!photo) return "";
  const raw = typeof photo === "string" ? photo : photo.url;
  return optimizeExternalImageUrl(resolveMediaUrl(raw), "main");
}

export function getPropertyCoverThumb(
  property: Pick<Property, "images" | "gallery" | "cover_thumbnail">,
): string {
  const source = property.cover_thumbnail || property.gallery?.[0] || property.images?.[0];
  return getPhotoThumbUrl(source);
}

export interface PhotoSectionGroup {
  section: string;
  items: { photo: PropertyPhoto; globalIndex: number }[];
}

export function groupPhotosBySection(photos: PropertyPhoto[]): PhotoSectionGroup[] {
  const buckets = new Map<string, { photo: PropertyPhoto; globalIndex: number }[]>();
  photos.forEach((photo, globalIndex) => {
    const section = photo.section?.trim() || "Other";
    const list = buckets.get(section) ?? [];
    list.push({ photo, globalIndex });
    buckets.set(section, list);
  });

  const orderIndex = new Map<string, number>(
    PHOTO_SECTIONS.map((name, idx) => [name.toLowerCase(), idx]),
  );

  return Array.from(buckets.entries())
    .sort(([a], [b]) => {
      const ia = orderIndex.get(a.toLowerCase());
      const ib = orderIndex.get(b.toLowerCase());
      if (ia !== undefined && ib !== undefined) return ia - ib;
      if (ia !== undefined) return -1;
      if (ib !== undefined) return 1;
      return a.localeCompare(b);
    })
    .map(([section, items]) => ({ section, items }));
}
