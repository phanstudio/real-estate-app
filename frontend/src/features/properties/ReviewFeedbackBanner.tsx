import { AlertTriangle, MessageSquareWarning } from "lucide-react";
import { StatusPill } from "../../components/ui";
import type { PropertyStatus } from "../../types";

interface ReviewFeedbackBannerProps {
  status?: PropertyStatus;
  reviewNotes?: string | null;
}

export function ReviewFeedbackBanner({ status, reviewNotes }: ReviewFeedbackBannerProps) {
  if (!status || status === "draft") return null;

  if (status === "published") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-xs text-amber-900">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">Re-approval Rule Active</p>
          <p className="mt-0.5 text-amber-800">
            This listing is currently live. Saving any changes as an Agent or Landlord will move it
            back to <strong>Pending Review</strong> until an Admin re-approves it.
          </p>
        </div>
      </div>
    );
  }

  if (status === "changes_requested" || status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-orange-300 bg-orange-50/80 p-4 text-xs text-orange-950">
        <MessageSquareWarning size={16} className="mt-0.5 shrink-0 text-orange-700" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold">Admin Review Feedback</span>
            <StatusPill status={status} />
          </div>
          <p className="text-orange-900">{reviewNotes || "Please address the reviewer feedback."}</p>
        </div>
      </div>
    );
  }

  return null;
}
