import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Combobox, Modal, type ComboboxOption } from "../../components/ui";
import { useFormDraft } from "../../hooks/useFormDraft";
import { inspectionsApi } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import type { InspectionMode, PropertyDetail } from "../../types";

const MODE_OPTIONS: ComboboxOption[] = [
  { value: "in_person", label: "In-Person Physical Inspection" },
  { value: "video_call", label: "Live Video Walkthrough" },
];

interface BookInspectionModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyDetail;
  onSuccess: () => void;
}

export function BookInspectionModal({
  open,
  onClose,
  property,
  onSuccess,
}: BookInspectionModalProps) {
  const navigate = useNavigate();
  const [defaultDateTime] = useState(() => {
    const tomorrow = new Date(Date.now() + 48 * 3600 * 1000);
    tomorrow.setHours(11, 0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const {
    values: draft,
    setValues: setDraft,
    restored,
    clearDraft,
  } = useFormDraft(`booking:${property.id}`, {
    dateTime: defaultDateTime,
    mode: "in_person" as string,
    notes: "",
  });
  const dateTime = draft.dateTime;
  const mode = (draft.mode as InspectionMode) || "in_person";
  const notes = draft.notes;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedDetails, setSubmittedDetails] = useState<{
    dateTime: string;
    mode: InspectionMode;
  } | null>(null);

  function handleClose() {
    setSubmittedDetails(null);
    setError("");
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const chosenIso = new Date(dateTime).toISOString();
    try {
      await inspectionsApi.book({
        property_id: property.id,
        scheduled_at: chosenIso,
        mode,
        notes,
      });
      clearDraft();
      setSubmittedDetails({ dateTime: chosenIso, mode });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not book inspection");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={submittedDetails ? "Viewing Request Sent" : "Schedule Property Inspection"}
      subtitle={property.title}
    >
      {submittedDetails ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-emerald-950">
                  Requested for {formatDateTime(submittedDetails.dateTime)}
                </p>
                <p className="mt-1 text-xs text-emerald-900/80">
                  Mode: {submittedDetails.mode === "in_person" ? "In-person physical viewing" : "Live video walkthrough"}. Your representative will confirm shortly.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink-muted hover:bg-stone"
            >
              Done
            </button>
            <button
              type="button"
              onClick={() => {
                handleClose();
                navigate("/account");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-5 py-2 text-xs font-medium text-white hover:opacity-90"
            >
              View in My Portal <ArrowRight size={13} />
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {restored && (
            <div className="flex items-center justify-between rounded-xl bg-stone px-3 py-2 text-[11px] text-ink-muted">
              <span>Booking draft restored.</span>
              <button type="button" onClick={clearDraft} className="font-semibold text-ink underline">
                Clear draft
              </button>
            </div>
          )}
          <Combobox
            label="Inspection Mode"
            options={MODE_OPTIONS}
            value={mode}
            onChange={(v) => setDraft((prev) => ({ ...prev, mode: v || "in_person" }))}
            clearable={false}
          />

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Preferred Date &amp; Time
            </span>
            <input
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDraft((prev) => ({ ...prev, dateTime: e.target.value }))}
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Notes (Optional)
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Any specific areas, title documents, or questions for the viewing?"
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
            />
          </label>

          {error && <p className="text-xs text-danger">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-line px-4 py-2 text-sm text-ink-muted hover:bg-stone"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-ink px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Booking..." : "Confirm Viewing Request"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
