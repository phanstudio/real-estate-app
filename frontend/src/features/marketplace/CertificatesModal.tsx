import { ExternalLink, FileCheck2, FileText } from "lucide-react";
import { Modal } from "../../components/ui";
import { resolveMediaUrl } from "../../lib/api";

const CERTIFICATE_META: Record<string, { label: string; summary: string }> = {
  c_of_o: {
    label: "Certificate of Occupancy (C of O)",
    summary:
      "Official state-issued title confirming legal statutory ownership and approved land use for the property.",
  },
  governors_consent: {
    label: "Governor's Consent",
    summary:
      "State government approval validating the transfer of ownership from a previous C of O holder to the current owner.",
  },
  deed_of_assignment: {
    label: "Deed of Assignment",
    summary:
      "Executed legal agreement transferring full property rights and interest from the seller to the buyer.",
  },
  gazette: {
    label: "Official Gazette",
    summary:
      "Government record confirming land excised and released back to the community for lawful residential or commercial ownership.",
  },
  registered_survey: {
    label: "Registered Survey Plan",
    summary:
      "Surveyor-general registered boundary plan confirming exact coordinates and confirming the land is free from government acquisition.",
  },
  excision: {
    label: "Excision",
    summary:
      "Official release of land from government control to indigenous owners with documented boundaries.",
  },
};

export function getCertificateLabel(docType: string): string {
  return CERTIFICATE_META[docType]?.label ?? docType.replaceAll("_", " ");
}

interface CertificatesModalProps {
  open: boolean;
  onClose: () => void;
  propertyTitle: string;
  docType: string;
  docUrl?: string | null;
}

export function CertificatesModal({
  open,
  onClose,
  propertyTitle,
  docType,
  docUrl,
}: CertificatesModalProps) {
  const meta = CERTIFICATE_META[docType] ?? {
    label: getCertificateLabel(docType),
    summary: "Title documentation attached to this property listing.",
  };
  const resolvedUrl = resolveMediaUrl(docUrl);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Property Certificates"
      subtitle={propertyTitle}
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-line bg-stone/50 p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-xs">
              <FileCheck2 size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-ink">{meta.label}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{meta.summary}</p>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            {resolvedUrl ? (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
              >
                <FileText size={14} /> Open Attached Certificate <ExternalLink size={12} />
              </a>
            ) : (
              <p className="text-xs text-ink-muted">
                Digital scan is not publicly downloadable; original certificate copies are available for verification with the agent during inspection.
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink hover:bg-stone"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
