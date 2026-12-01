import { useEffect, useMemo, useState } from "react";
import { Combobox, GlassBentoCard, type ComboboxOption } from "../../components/ui";
import { useCatalog } from "../../hooks/useCatalog";
import { uploadsApi, usersApi } from "../../lib/api";
import type { PropertyPayload, UserSummary } from "../../types";

interface PropertyTitlePartnersSectionProps {
  form: PropertyPayload;
  onUpdate: (patch: Partial<PropertyPayload>) => void;
}

export function PropertyTitlePartnersSection({
  form,
  onUpdate,
}: PropertyTitlePartnersSectionProps) {
  const { catalog } = useCatalog();
  const [partners, setPartners] = useState<UserSummary[]>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    usersApi.directory().then(setPartners).catch(() => {});
  }, []);

  const titleOptions = useMemo<ComboboxOption[]>(
    () => catalog.title_document_types.map((t) => ({ value: t.value, label: t.label })),
    [catalog.title_document_types],
  );

  const landlordOptions = useMemo<ComboboxOption[]>(
    () =>
      partners
        .filter((u) => u.role === "landlord")
        .map((u) => ({
          value: u.id,
          label: u.name,
          subtitle: u.agency_name || u.email,
          badge: u.is_verified_partner ? "Verified" : undefined,
        })),
    [partners],
  );

  const agentOptions = useMemo<ComboboxOption[]>(
    () =>
      partners
        .filter((u) => u.role === "agent")
        .map((u) => ({
          value: u.id,
          label: u.name,
          subtitle: u.agency_name || u.email,
          badge: u.is_verified_partner ? "Verified" : undefined,
        })),
    [partners],
  );

  async function handleDocUpload(file?: File) {
    if (!file) return;
    setUploadingDoc(true);
    try {
      const res = await uploadsApi.uploadFile(file);
      onUpdate({ title_document_url: res.url });
    } finally {
      setUploadingDoc(false);
    }
  }

  return (
    <GlassBentoCard title="5. Nigerian Title Verification & Partner Assignment">
      <div className="grid gap-4 sm:grid-cols-2">
        <Combobox
          label="Title Document Type"
          options={titleOptions}
          value={form.title_document_type}
          onChange={(v) => onUpdate({ title_document_type: v || "c_of_o" })}
          clearable={false}
        />

        <label className="block space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
            Upload Title Document Scan (PDF / Image)
          </span>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={(e) => handleDocUpload(e.target.files?.[0])}
            className="w-full rounded-xl border border-line bg-stone px-3 py-2 text-xs text-ink"
          />
          {uploadingDoc && <span className="text-xs text-ink-muted">Uploading document...</span>}
          {form.title_document_url && (
            <span className="block truncate text-xs text-emerald-700">
              Attached: {form.title_document_url}
            </span>
          )}
        </label>

        <Combobox
          label="Link Landlord (Optional)"
          options={landlordOptions}
          value={form.landlord_id ?? ""}
          onChange={(v) => onUpdate({ landlord_id: v || null })}
          placeholder="Search registered landlords..."
          searchPlaceholder="Search landlord by name or firm..."
        />

        <Combobox
          label="Assign Licensed Agent (Optional)"
          options={agentOptions}
          value={form.agent_id ?? ""}
          onChange={(v) => onUpdate({ agent_id: v || null })}
          placeholder="Search registered agents..."
          searchPlaceholder="Search agent by name or agency..."
        />
      </div>
    </GlassBentoCard>
  );
}
