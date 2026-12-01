import { ShieldAlert, ShieldCheck } from "lucide-react";
import { cn, titleDocLabel } from "../../lib/format";

interface TitleBadgeProps {
  docType: string;
  verified: boolean;
  compact?: boolean;
}

export function TitleBadge({ docType, verified, compact = false }: TitleBadgeProps) {
  const shortMap: Record<string, string> = {
    c_of_o: "C of O",
    governors_consent: "Gov. Consent",
    deed_of_assignment: "Deed of Assignment",
    gazette: "Gazette",
    registered_survey: "Reg. Survey",
    excision: "Excision",
  };
  const label = compact ? shortMap[docType] ?? docType : titleDocLabel(docType);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        verified
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-800",
      )}
    >
      {verified ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
      <span>{label}</span>
      {!compact && (
        <span className="text-[10px] uppercase tracking-wider opacity-80">
          · {verified ? "Admin Verified" : "Pending Verification"}
        </span>
      )}
    </span>
  );
}
