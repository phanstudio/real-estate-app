import { Images } from "lucide-react";
import { resolveMediaUrl } from "../../lib/api";

interface PropertyBentoGalleryProps {
  title: string;
  images: string[];
  onOpenLightbox: (startIndex?: number) => void;
}

export function PropertyBentoGallery({
  title,
  images,
  onOpenLightbox,
}: PropertyBentoGalleryProps) {
  const safeImages = images.length > 0 ? images : [];
  const main = safeImages[0];
  const side = safeImages.slice(1, 5);

  return (
    <div className="relative grid gap-3 md:grid-cols-4 md:grid-rows-2">
      <button
        type="button"
        onClick={() => onOpenLightbox(0)}
        className="group relative overflow-hidden rounded-3xl bg-stone md:col-span-2 md:row-span-2 md:h-[440px]"
      >
        {main ? (
          <img
            src={resolveMediaUrl(main)}
            alt={title}
            className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-103 md:h-full"
          />
        ) : (
          <div className="flex h-72 items-center justify-center text-sm text-ink-faint md:h-full">
            No imagery uploaded
          </div>
        )}
      </button>

      {side.map((img, idx) => (
        <button
          key={`${img}-${idx}`}
          type="button"
          onClick={() => onOpenLightbox(idx + 1)}
          className="group relative hidden overflow-hidden rounded-3xl bg-stone md:block md:h-[214px]"
        >
          <img
            src={resolveMediaUrl(img)}
            alt={`${title} view ${idx + 2}`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>
      ))}

      {safeImages.length > 1 && (
        <button
          type="button"
          onClick={() => onOpenLightbox(0)}
          className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-medium text-white shadow-lg hover:opacity-90"
        >
          <Images size={14} /> Show All Photos ({safeImages.length})
        </button>
      )}
    </div>
  );
}
