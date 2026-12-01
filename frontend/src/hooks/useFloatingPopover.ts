import { useEffect, useRef, useState } from "react";

export function useFloatingPopover(isOpen: boolean, onClose: () => void) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 240,
  });

  useEffect(() => {
    if (!isOpen) return;

    function updatePosition() {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openAbove = spaceBelow < 280 && rect.top > spaceBelow;
      setCoords({
        top: openAbove ? Math.max(12, rect.top - 300) : rect.bottom + 6,
        left: Math.min(rect.left, Math.max(12, window.innerWidth - Math.max(rect.width, 260) - 12)),
        width: Math.max(rect.width, 240),
      });
    }

    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleOutside);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleOutside);
    };
  }, [isOpen, onClose]);

  return { triggerRef, popoverRef, coords };
}
