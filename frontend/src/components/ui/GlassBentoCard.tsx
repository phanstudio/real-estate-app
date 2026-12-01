import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "../../lib/format";

interface GlassBentoCardProps {
  title?: string;
  icon?: ReactNode;
  action?: ReactNode;
  onExpand?: () => void;
  dark?: boolean;
  className?: string;
  children: ReactNode;
}

export function GlassBentoCard({
  title,
  icon,
  action,
  onExpand,
  dark = false,
  className,
  children,
}: GlassBentoCardProps) {
  return (
    <section
      className={cn(
        "rounded-3xl p-5 transition-all",
        dark ? "glass-bento-dark" : "glass-bento",
        className,
      )}
    >
      {(title || action || onExpand) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {icon && (
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-sm",
                  dark ? "bg-white/10 text-white" : "bg-black/5 text-ink",
                )}
              >
                {icon}
              </span>
            )}
            {title && (
              <h3
                className={cn(
                  "text-sm font-medium tracking-tight",
                  dark ? "text-white/90" : "text-ink",
                )}
              >
                {title}
              </h3>
            )}
          </div>
          <div className="flex items-center gap-2">
            {action}
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                  dark ? "hover:bg-white/10 text-white/70" : "hover:bg-black/5 text-ink-muted",
                )}
                aria-label="Open section"
              >
                <ArrowUpRight size={15} />
              </button>
            )}
          </div>
        </header>
      )}
      {children}
    </section>
  );
}
