import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SCROLL_PREFIX = "jajarent.scroll:";
const LAST_ROUTE_KEY = "jajarent.last_route";

export function getSavedLastRoute(): string | null {
  try {
    return localStorage.getItem(LAST_ROUTE_KEY);
  } catch {
    return null;
  }
}

export function useRouteMemory() {
  const location = useLocation();
  const fullPath = `${location.pathname}${location.search}`;

  useEffect(() => {
    // Remember last active non-auth route for app reopen
    if (!["/login", "/register"].includes(location.pathname)) {
      try {
        localStorage.setItem(LAST_ROUTE_KEY, fullPath);
      } catch {
        /* ignore */
      }
    }

    // Restore scroll position for this route if returning from a sheet/error/alternatives
    try {
      const saved = sessionStorage.getItem(`${SCROLL_PREFIX}${fullPath}`);
      if (saved) {
        const y = Number(saved);
        if (!Number.isNaN(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior }));
        }
      }
    } catch {
      /* ignore */
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        try {
          sessionStorage.setItem(`${SCROLL_PREFIX}${fullPath}`, String(window.scrollY));
        } catch {
          /* ignore */
        }
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [fullPath, location.pathname]);
}
