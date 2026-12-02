import { getPhotoMainUrl, getPhotoThumbUrl } from "../../lib/media";
import type { PropertyPhoto } from "../../types";

interface PropertyBentoGalleryProps {
  title: string;
  photos: PropertyPhoto[];
  onOpenTour: () => void;
  onOpenPhoto: (index: number) => void;
}

function ShowAllPhotosBar({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 w-full shrink-0 cursor-pointer items-center justify-between rounded-xl bg-[#161618] px-4 text-white transition-colors hover:bg-[#242428]"
    >
      <span className="text-[13px] font-medium tracking-tight">Show All Photos</span>
      <span className="font-sans text-[13px] font-medium text-white/75 tabular-nums">{count}</span>
    </button>
  );
}

function GalleryTile({
  photo,
  alt,
  src,
  onClick,
  priority = false,
  className = "",
}: {
  photo: PropertyPhoto;
  alt: string;
  src: string;
  onClick: () => void;
  priority?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`View ${photo.section || "property"} photo${photo.caption ? `: ${photo.caption}` : ""}`}
      className={`group relative overflow-hidden rounded-xl bg-stone cursor-pointer ${className}`}
    >
      <img
        src={src}
        alt={photo.caption || alt}
        loading="eager"
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />
    </button>
  );
}

export function PropertyBentoGallery({
  title,
  photos,
  onOpenTour,
  onOpenPhoto,
}: PropertyBentoGalleryProps) {
  const count = photos.length;

  if (count === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-line bg-stone text-sm text-ink-faint md:h-[460px] lg:h-[520px]">
        No imagery uploaded
      </div>
    );
  }

  return (
    <div>
      {/* Mobile / Small tablet gallery */}
      <div className="space-y-2.5 md:hidden">
        <GalleryTile
          photo={photos[0]}
          alt={title}
          src={getPhotoMainUrl(photos[0])}
          onClick={() => onOpenPhoto(0)}
          priority
          className="block aspect-[4/3] w-full"
        />
        {count > 1 && (
          <div className="grid grid-cols-3 gap-2">
            {photos.slice(1, 4).map((photo, idx) => (
              <GalleryTile
                key={`${photo.url}-${idx + 1}`}
                photo={photo}
                alt={`${title} view ${idx + 2}`}
                src={getPhotoThumbUrl(photo)}
                onClick={() => onOpenPhoto(idx + 1)}
                className="aspect-[4/3] w-full rounded-lg"
              />
            ))}
          </div>
        )}
        <ShowAllPhotosBar count={count} onClick={onOpenTour} />
      </div>

      {/* Desktop 3-column bento matching reference layout */}
      <div className="hidden md:block">
        {count >= 4 && (
          <div className="grid h-[460px] grid-cols-[2fr_1fr_1fr] gap-2.5 lg:h-[520px]">
            <GalleryTile
              photo={photos[0]}
              alt={title}
              src={getPhotoMainUrl(photos[0])}
              onClick={() => onOpenPhoto(0)}
              priority
              className="h-full w-full"
            />
            <div className="grid h-full min-h-0 grid-rows-2 gap-2.5">
              <GalleryTile
                photo={photos[1]}
                alt={`${title} view 2`}
                src={getPhotoThumbUrl(photos[1])}
                onClick={() => onOpenPhoto(1)}
                className="h-full w-full"
              />
              <GalleryTile
                photo={photos[2]}
                alt={`${title} view 3`}
                src={getPhotoThumbUrl(photos[2])}
                onClick={() => onOpenPhoto(2)}
                className="h-full w-full"
              />
            </div>
            <div className="flex h-full min-h-0 flex-col gap-2.5">
              <GalleryTile
                photo={photos[3]}
                alt={`${title} view 4`}
                src={getPhotoThumbUrl(photos[3])}
                onClick={() => onOpenPhoto(3)}
                className="min-h-0 w-full flex-1"
              />
              <ShowAllPhotosBar count={count} onClick={onOpenTour} />
            </div>
          </div>
        )}

        {count === 3 && (
          <div className="grid h-[460px] grid-cols-[2fr_1fr_1fr] gap-2.5 lg:h-[520px]">
            <GalleryTile
              photo={photos[0]}
              alt={title}
              src={getPhotoMainUrl(photos[0])}
              onClick={() => onOpenPhoto(0)}
              priority
              className="h-full w-full"
            />
            <GalleryTile
              photo={photos[1]}
              alt={`${title} view 2`}
              src={getPhotoThumbUrl(photos[1])}
              onClick={() => onOpenPhoto(1)}
              className="h-full w-full"
            />
            <div className="flex h-full min-h-0 flex-col gap-2.5">
              <GalleryTile
                photo={photos[2]}
                alt={`${title} view 3`}
                src={getPhotoThumbUrl(photos[2])}
                onClick={() => onOpenPhoto(2)}
                className="min-h-0 w-full flex-1"
              />
              <ShowAllPhotosBar count={count} onClick={onOpenTour} />
            </div>
          </div>
        )}

        {count === 2 && (
          <div className="grid h-[460px] grid-cols-[3fr_2fr] gap-2.5 lg:h-[520px]">
            <GalleryTile
              photo={photos[0]}
              alt={title}
              src={getPhotoMainUrl(photos[0])}
              onClick={() => onOpenPhoto(0)}
              priority
              className="h-full w-full"
            />
            <div className="flex h-full min-h-0 flex-col gap-2.5">
              <GalleryTile
                photo={photos[1]}
                alt={`${title} view 2`}
                src={getPhotoMainUrl(photos[1])}
                onClick={() => onOpenPhoto(1)}
                className="min-h-0 w-full flex-1"
              />
              <ShowAllPhotosBar count={count} onClick={onOpenTour} />
            </div>
          </div>
        )}

        {count === 1 && (
          <div className="flex flex-col gap-2.5">
            <GalleryTile
              photo={photos[0]}
              alt={title}
              src={getPhotoMainUrl(photos[0])}
              onClick={() => onOpenPhoto(0)}
              priority
              className="h-[420px] w-full lg:h-[480px]"
            />
            <ShowAllPhotosBar count={count} onClick={onOpenTour} />
          </div>
        )}
      </div>
    </div>
  );
}
