export function cn(...inputs: (string | false | null | undefined)[]): string {
  return inputs.filter(Boolean).join(" ");
}

export function formatNaira(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return "₦0";
  if (compact) {
    if (amount >= 1_000_000_000) {
      return `₦${(amount / 1_000_000_000).toFixed(2).replace(/\.00$/, "")}B`;
    }
    if (amount >= 1_000_000) {
      return `₦${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
    }
    if (amount >= 1_000) {
      return `₦${Math.round(amount / 1_000)}K`;
    }
  }
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function rentPeriodSuffix(period: string): string {
  if (period === "yearly") return "/ yr";
  if (period === "monthly") return "/ mo";
  if (period === "nightly") return "/ night";
  return "";
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function titleDocLabel(docType: string): string {
  const map: Record<string, string> = {
    c_of_o: "Certificate of Occupancy (C of O)",
    governors_consent: "Governor's Consent",
    deed_of_assignment: "Deed of Assignment",
    gazette: "Official Gazette",
    registered_survey: "Registered Survey",
    excision: "Excision",
  };
  return map[docType] ?? docType;
}

export function listingTypeLabel(type: string): string {
  const map: Record<string, string> = {
    buy: "For Sale",
    rent: "For Rent",
    shortlet: "Shortlet",
    land: "Land",
    off_plan: "Off-Plan",
    commercial: "Commercial",
  };
  return map[type] ?? type;
}
