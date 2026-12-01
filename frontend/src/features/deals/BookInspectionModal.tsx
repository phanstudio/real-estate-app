import { useState } from "react";
import { Combobox, Modal, type ComboboxOption } from "../../components/ui";
import { inspectionsApi } from "../../lib/api";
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
  const [dateTime, setDateTime] = useState(() => {
    const tomorrow = new Date(Date.now() + 48 * 3600 * 1000);
    tomorrow.setHours(11, 0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [mode, setMode] = useState<InspectionMode>("in_person");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await inspectionsApi.book({
        property_id: property.id,
        scheduled_at: new Date(dateTime).toISOString(),
        mode,
        notes,
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not book inspection");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule Property Inspection"
      subtitle={property.title}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Combobox
          label="Inspection Mode"
          options={MODE_OPTIONS}
          value={mode}
          onChange={(v) => setMode((v as InspectionMode) || "in_person")}
          clearable={false}
        />

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Preferred Date & Time
          </span>
          <input
            type="datetime-local"
            required
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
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
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any specific areas, title documents, or questions for the viewing?"
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </label>

        {error && <p className="text-xs text-danger">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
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
    </Modal>
  );
}
