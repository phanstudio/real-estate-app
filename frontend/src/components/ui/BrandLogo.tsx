import { cn } from "../../lib/format";

interface JajaRentMarkProps {
  size?: number;
  className?: string;
  showBackground?: boolean;
}

/** Official JajaRent house-with-chimney-and-keyhole brand mark. */
export function JajaRentMark({
  size = 36,
  className,
  showBackground = true,
}: JajaRentMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {showBackground && <rect width="64" height="64" rx="14" fill="#023A2F" />}
      <path
        d="M40.5 15.8A1.6 1.6 0 0 1 42.1 14.2H45.9A1.6 1.6 0 0 1 47.5 15.8V26.8L40.5 21V15.8Z"
        fill="#FE9A4E"
      />
      <path
        d="M17.5 27.5V48.5A2.8 2.8 0 0 0 20.3 51.3H43.7A2.8 2.8 0 0 0 46.5 48.5V27.5"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 30.5L32 13.5L52.5 30.5"
        stroke="#FFFFFF"
        strokeWidth="5.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24.2 53.9V39.2A7.8 7.8 0 0 1 39.8 39.2V53.9H24.2Z"
        fill="#FE9A4E"
      />
      <circle cx="32" cy="40.5" r="2.7" fill="#023A2F" />
      <path
        d="M30.6 42.2L29.5 48.8A0.8 0.8 0 0 0 30.3 49.6H33.7A0.8 0.8 0 0 0 34.5 48.8L33.4 42.2H30.6Z"
        fill="#023A2F"
      />
    </svg>
  );
}

interface JajaRentBrandProps {
  size?: number;
  subtitle?: string;
  dark?: boolean;
  className?: string;
}

/** Combined JajaRent icon mark and wordmark lockup. */
export function JajaRentBrand({
  size = 36,
  subtitle,
  dark = false,
  className,
}: JajaRentBrandProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <JajaRentMark size={size} showBackground={!dark} />
      <div className="leading-none">
        <span
          className={cn(
            "font-display text-base font-bold tracking-tight",
            dark ? "text-white" : "text-brand",
          )}
        >
          JajaRent
        </span>
        {subtitle && (
          <span
            className={cn(
              "mt-0.5 block text-[10px] font-medium uppercase tracking-[0.16em]",
              dark ? "text-white/70" : "text-ink-faint",
            )}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
