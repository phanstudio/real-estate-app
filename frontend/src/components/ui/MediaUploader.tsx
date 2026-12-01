import { useRef, useState } from "react";
import { ImagePlus, Link2, Trash2, UploadCloud } from "lucide-react";
import { resolveMediaUrl, uploadsApi } from "../../lib/api";

interface MediaUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
}

export function MediaUploader({ images, onChange }: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadsApi.uploadFile(file);
        uploaded.push(res.url);
      }
      onChange([...images, ...uploaded]);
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
    onChange([...images, clean]);
    setUrlInput("");
  }

  return (
    <div className="space-y-3">
      <div
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-stone/60 px-4 py-6 text-center transition-colors hover:bg-stone"
      >
        <UploadCloud size={22} className="mb-2 text-ink-muted" />
        <p className="text-sm font-medium text-ink">
          {uploading ? "Uploading property photos..." : "Click to upload property images"}
        </p>
        <p className="mt-0.5 text-xs text-ink-faint">JPG, PNG, or WEBP up to 10MB each</p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an architectural image URL (https://...)"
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

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img, idx) => (
            <div
              key={`${img}-${idx}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-stone"
            >
              <img
                src={resolveMediaUrl(img)}
                alt={`Listing preview ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              {idx === 0 && (
                <span className="absolute top-2 left-2 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-medium text-white">
                  Cover
                </span>
              )}
              <button
                type="button"
                onClick={() => onChange(images.filter((_, i) => i !== idx))}
                className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-danger opacity-0 shadow transition-opacity group-hover:opacity-100"
                aria-label="Remove photo"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
