import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, LayoutGrid, X } from "lucide-react";
import { getPhotoMainUrl, getPhotoThumbUrl, groupPhotosBySection } from "../../lib/media";
import { cn } from "../../lib/format";
import type { PropertyPhoto } from "../../types";

export type GalleryViewMode = "tour" | "lightbox";

interface PhotoLightboxModalProps {
  open: boolean;
  mode: GalleryViewMode;
  title: string;
  photos: PropertyPhoto[];
  index: number;
  onModeChange: (mode: GalleryViewMode) => void;
  onIndexChange: (next: number) => void;
  onClose: () => void;
}

export function PhotoLightboxModal({
  open,
  mode,
  title,
  photos,
  index,
  onModeChange,
  onIndexChange,
  onClose,
}: PhotoLightboxModalProps) {
  const tourScrollRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const filmstripRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const sectionGroups = useMemo(() => groupPhotosBySection(photos), [photos]);
  const [activeSection, setActiveSection] = useState<string>(sectionGroups[0]?.section ?? "");
  const resolvedActiveSection = sectionGroups.some((g) => g.section === activeSection)
    ? activeSection
    : (sectionGroups[0]?.section ?? "");

  const safeIndex = photos.length > 0 ? ((index % photos.length) + photos.length) % photos.length : 0;
  const current = photos[safeIndex] ?? photos[0];

  // Body scroll lock & keyboard navigation
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (mode === "lightbox" && photos.length > 1) {
        if (e.key === "ArrowLeft") {
          onIndexChange((safeIndex - 1 + photos.length) % photos.length);
        } else if (e.key === "ArrowRight") {
          onIndexChange((safeIndex + 1) % photos.length);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, mode, photos.length, safeIndex, onIndexChange, onClose]);

  // Scroll-spy for Airbnb room sections in Photo Tour mode
  useEffect(() => {
    if (!open || mode !== "tour" || !tourScrollRef.current || sectionGroups.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const sec = visible[0].target.getAttribute("data-section");
          if (sec) setActiveSection(sec);
        }
      },
      {
        root: tourScrollRef.current,
        rootMargin: "-15% 0px -65% 0px",
        threshold: 0.05,
      },
    );

    for (const group of sectionGroups) {
      const el = sectionRefs.current[group.section];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [open, mode, sectionGroups]);

  // Keep active thumbnail centered in lightbox filmstrip
  useEffect(() => {
    if (!open || mode !== "lightbox" || !filmstripRef.current) return;
    const activeEl = filmstripRef.current.querySelector<HTMLElement>(
      `[data-thumb-index="${safeIndex}"]`,
    );
    activeEl?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [open, mode, safeIndex]);

  if (!open || photos.length === 0) return null;

  function scrollToSection(section: string) {
    setActiveSection(section);
    const el = sectionRefs.current[section];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  if (mode === "tour") {
    return createPortal(
      <div
        ref={tourScrollRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${title} photo tour`}
        className="fixed inset-0 z-50 overflow-y-auto bg-white text-ink"
      >
        {/* Sticky Airbnb-style top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/80 bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-stone"
          >
            <ChevronLeft size={16} /> Back
          </button>

          <div className="flex min-w-0 items-center gap-2 px-3">
            <span className="truncate text-sm font-medium text-ink">{title}</span>
            <span className="hidden shrink-0 rounded-full bg-stone px-2.5 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-block">
              {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo tour"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-ink-muted transition-colors hover:bg-stone hover:text-ink"
          >
            <X size={16} />
          </button>
        </header>

        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Photo tour
            </h2>
            <p className="text-xs text-ink-muted">
              {sectionGroups.length} {sectionGroups.length === 1 ? "space" : "spaces"} · Click any
              photo for full-screen view
            </p>
          </div>

          {/* Horizontal room-section jump strip */}
          <div className="mt-5 flex gap-3.5 overflow-x-auto pb-3">
            {sectionGroups.map((group) => {
              const firstPhoto = group.items[0].photo;
              const isActive = resolvedActiveSection === group.section;
              return (
                <button
                  key={group.section}
                  type="button"
                  onClick={() => scrollToSection(group.section)}
                  className="group shrink-0 cursor-pointer text-left"
                >
                  <div
                    className={cn(
                      "aspect-[4/3] w-32 overflow-hidden rounded-xl bg-stone transition-all sm:w-40",
                      isActive
                        ? "ring-2 ring-ink ring-offset-2"
                        : "opacity-85 hover:opacity-100",
                    )}
                  >
                    <img
                      src={getPhotoThumbUrl(firstPhoto)}
                      alt={group.section}
                      loading="eager"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p
                    className={cn(
                      "mt-2 text-xs font-medium",
                      isActive ? "text-ink" : "text-ink-muted group-hover:text-ink",
                    )}
                  >
                    {group.section}
                  </p>
                  <p className="text-[11px] text-ink-faint">
                    {group.items.length} {group.items.length === 1 ? "photo" : "photos"}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Room-by-room vertical editorial sections */}
          <div className="mt-8 space-y-12 pb-16">
            {sectionGroups.map((group) => (
              <section
                key={group.section}
                data-section={group.section}
                ref={(el) => {
                  sectionRefs.current[group.section] = el;
                }}
                className="grid scroll-mt-24 items-start gap-6 border-t border-line/70 pt-10 lg:grid-cols-[240px_1fr]"
              >
                <div className="lg:sticky lg:top-24">
                  <h3 className="font-display text-xl font-semibold text-ink">{group.section}</h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {group.items.length} {group.items.length === 1 ? "photo" : "photos"}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {group.items.map((item, idx) => {
                    const isLoneLast =
                      group.items.length >= 3 &&
                      idx === group.items.length - 1 &&
                      idx % 3 === 1;
                    const isFullSpan =
                      group.items.length === 1 ||
                      (group.items.length >= 3 && idx % 3 === 0) ||
                      isLoneLast;

                    return (
                      <figure
                        key={`${item.photo.url}-${item.globalIndex}`}
                        className={isFullSpan ? "sm:col-span-2" : ""}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onIndexChange(item.globalIndex);
                            onModeChange("lightbox");
                          }}
                          className={cn(
                            "group relative block w-full cursor-pointer overflow-hidden rounded-xl bg-stone",
                            isFullSpan ? "aspect-[16/10]" : "aspect-[4/3]",
                          )}
                        >
                          <img
                            src={
                              isFullSpan
                                ? getPhotoMainUrl(item.photo)
                                : getPhotoThumbUrl(item.photo)
                            }
                            alt={item.photo.caption || `${group.section} photo ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                          />
                          <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
                        </button>
                        {item.photo.caption && (
                          <figcaption className="mt-2 text-xs leading-relaxed text-ink-muted">
                            {item.photo.caption}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo ${safeIndex + 1} of ${photos.length}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#0c0c0e] text-white"
    >
      {/* Top Theater Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onModeChange("tour")}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20"
        >
          <LayoutGrid size={14} /> Photo tour
        </button>

        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="tabular-nums text-white/90">
            {safeIndex + 1} / {photos.length}
          </span>
          <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-white/85">
            {current.section}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X size={16} />
        </button>
      </header>

      {/* Main High-Res WebP Stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-2 sm:px-16"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || photos.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) < 45) return;
          if (delta > 0) {
            onIndexChange((safeIndex - 1 + photos.length) % photos.length);
          } else {
            onIndexChange((safeIndex + 1) % photos.length);
          }
        }}
      >
        <img
          src={getPhotoMainUrl(current)}
          alt={current.caption || `${title} - ${current.section}`}
          className="max-h-full max-w-full rounded-lg object-contain select-none"
        />

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onIndexChange((safeIndex - 1 + photos.length) % photos.length)}
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition-transform hover:scale-105 sm:left-5"
              aria-label="Previous photo"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((safeIndex + 1) % photos.length)}
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow-lg transition-transform hover:scale-105 sm:right-5"
              aria-label="Next photo"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {/* Caption & Thumbnail Filmstrip */}
      <footer className="shrink-0 border-t border-white/10 bg-black/30 px-4 py-3 sm:px-6">
        {current.caption && (
          <p className="mb-2.5 text-center text-xs text-white/80">{current.caption}</p>
        )}
        {photos.length > 1 && (
          <div
            ref={filmstripRef}
            className="flex items-center justify-start gap-2 overflow-x-auto py-1 sm:justify-center"
          >
            {photos.map((photo, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`${photo.url}-${idx}`}
                  data-thumb-index={idx}
                  type="button"
                  onClick={() => onIndexChange(idx)}
                  aria-label={`Jump to photo ${idx + 1} (${photo.section})`}
                  className={cn(
                    "h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md transition-all",
                    isActive ? "opacity-100 ring-2 ring-white" : "opacity-45 hover:opacity-80",
                  )}
                >
                  <img
                    src={getPhotoThumbUrl(photo)}
                    alt={`${photo.section} thumbnail ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </footer>
    </div>,
    document.body,
  );
}
