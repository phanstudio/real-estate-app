import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { uploadsApi } from "../../lib/api";
import { cn } from "../../lib/format";
import { getPhotoThumbUrl, PHOTO_SECTIONS } from "../../lib/media";
import type { PropertyPhoto } from "../../types";

interface MediaUploaderProps {
  gallery: PropertyPhoto[];
  onChange: (gallery: PropertyPhoto[]) => void;
}

export function MediaUploader({ gallery, onChange }: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [defaultSection, setDefaultSection] = useState<string>(
    gallery.length === 0 ? "Exterior" : "Living Room",
  );
  const [error, setError] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const uploaded: PropertyPhoto[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadsApi.uploadFile(file);
        uploaded.push({
          url: res.url,
          thumbnail_url: res.thumbnail_url ?? res.url,
          section: defaultSection,
          caption: "",
        });
      }
      onChange([...gallery, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function addUrl() {
    const clean = urlInput.trim();
    if (!clean) return;
    onChange([
      ...gallery,
      {
        url: clean,
        thumbnail_url: clean,
        section: defaultSection,
        caption: "",
      },
    ]);
    setUrlInput("");
  }

  function updatePhoto(idx: number, patch: Partial<PropertyPhoto>) {
    onChange(gallery.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function movePhoto(fromIdx: number, toIdx: number) {
    if (toIdx < 0 || toIdx >= gallery.length || fromIdx === toIdx) return;
    const next = [...gallery];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(next);
  }

  function setCover(idx: number) {
    movePhoto(idx, 0);
  }

  return (
    <div className="space-y-4">
      {/* Target room section selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-stone/40 px-4 py-2.5">
        <div className="text-xs text-ink-muted">
          <span className="font-medium text-ink">Room section for next upload:</span> photos are
          auto-converted to WebP (main + fast CDN thumbnail) and grouped like an Airbnb photo tour.
        </div>
        <select
          aria-label="Room section for next upload"
          value={defaultSection}
          onChange={(e) => setDefaultSection(e.target.value)}
          className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink"
        >
          {PHOTO_SECTIONS.map((sec) => (
            <option key={sec} value={sec}>
              {sec}
            </option>
          ))}
        </select>
      </div>

      {/* Drag & drop + click upload zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition-colors",
          dragging
            ? "border-ink bg-stone"
            : "border-line-strong bg-stone/60 hover:bg-stone",
        )}
      >
        <UploadCloud size={22} className="mb-2 text-ink-muted" />
        <p className="text-sm font-medium text-ink">
          {uploading
            ? "Optimizing to WebP (main + thumbnail)..."
            : `Drop or click to upload photos into "${defaultSection}"`}
        </p>
        <p className="mt-0.5 text-xs text-ink-faint">
          JPG, PNG, or WEBP up to 10MB each · Auto-converted to WebP
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>

      {/* Paste URL */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={`Or paste an image URL for "${defaultSection}" (https://...)`}
            className="w-full rounded-xl border border-line bg-white py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-faint"
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink hover:bg-stone"
        >
          <ImagePlus size={14} /> Add URL
        </button>
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      {/* Photo management cards */}
      {gallery.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((photo, idx) => {
            const isWebp =
              photo.url.toLowerCase().includes(".webp") ||
              photo.url.toLowerCase().includes("fm=webp");
            return (
              <div
                key={`${photo.url}-${idx}`}
                className="group overflow-hidden rounded-2xl border border-line bg-white shadow-xs"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-stone">
                  <img
                    src={getPhotoThumbUrl(photo)}
                    alt={photo.caption || `Listing preview ${idx + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />

                  {idx === 0 ? (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-ink/90 px-2.5 py-0.5 text-[10px] font-medium text-white">
                      <Star size={10} className="fill-white" /> Cover
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCover(idx)}
                      className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 hover:bg-white"
                    >
                      Set Cover
                    </button>
                  )}

                  {isWebp && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white">
                      WebP
                    </span>
                  )}

                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, idx - 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow hover:bg-white"
                        aria-label="Move photo left"
                      >
                        <ChevronLeft size={13} />
                      </button>
                    )}
                    {idx < gallery.length - 1 && (
                      <button
                        type="button"
                        onClick={() => movePhoto(idx, idx + 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink shadow hover:bg-white"
                        aria-label="Move photo right"
                      >
                        <ChevronRight size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onChange(gallery.filter((_, i) => i !== idx))}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-danger shadow hover:bg-white"
                      aria-label="Remove photo"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 p-3">
                  <select
                    aria-label={`Section for photo ${idx + 1}`}
                    value={photo.section}
                    onChange={(e) => updatePhoto(idx, { section: e.target.value })}
                    className="w-full rounded-xl border border-line bg-stone/50 px-2.5 py-1.5 text-xs font-medium text-ink"
                  >
                    {PHOTO_SECTIONS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                    {!PHOTO_SECTIONS.includes(photo.section as (typeof PHOTO_SECTIONS)[number]) && (
                      <option value={photo.section}>{photo.section}</option>
                    )}
                  </select>
                  <input
                    type="text"
                    value={photo.caption ?? ""}
                    onChange={(e) => updatePhoto(idx, { caption: e.target.value })}
                    placeholder="Optional caption (e.g. Double-height living area)"
                    className="w-full rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-faint"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
