import { ChevronLeft, ChevronRight } from "lucide-react";
import { resolveMediaUrl } from "../../lib/api";
import { Modal } from "../../components/ui";

interface PhotoLightboxModalProps {
  open: boolean;
  images: string[];
  index: number;
  onIndexChange: (next: number) => void;
  onClose: () => void;
}

export function PhotoLightboxModal({
  open,
  images,
  index,
  onIndexChange,
  onClose,
}: PhotoLightboxModalProps) {
  if (images.length === 0) return null;
  const current = images[index] ?? images[0];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Property Gallery (${index + 1} / ${images.length})`}
      maxWidthClass="max-w-4xl"
    >
      <div className="relative overflow-hidden rounded-2xl bg-black">
        <img
          src={resolveMediaUrl(current)}
          alt={`Photo ${index + 1}`}
          className="max-h-[65vh] w-full object-contain"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow"
              aria-label="Previous photo"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((index + 1) % images.length)}
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow"
              aria-label="Next photo"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
