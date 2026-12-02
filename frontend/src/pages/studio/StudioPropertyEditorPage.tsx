import { useEffect, useState } from "react";
import { Save, Send } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  PropertyBasicsSection,
  PropertyLocationPricingSection,
  PropertySpecsMediaSection,
  PropertyTitlePartnersSection,
  ReviewFeedbackBanner,
} from "../../features/properties";
import { propertiesApi } from "../../lib/api";
import { normalizePropertyGallery } from "../../lib/media";
import type { PropertyPayload, PropertyStatus } from "../../types";

const EMPTY_FORM: PropertyPayload = {
  title: "",
  summary: "",
  description: "",
  listing_type: "buy",
  property_type: "duplex",
  price_ngn: 0,
  rent_period: "one_time",
  agency_fee_ngn: 0,
  legal_fee_ngn: 0,
  caution_fee_ngn: 0,
  service_charge_ngn: 0,
  state: "",
  city: "",
  area: "",
  address: "",
  latitude: null,
  longitude: null,
  bedrooms: 0,
  bathrooms: 0,
  toilets: 0,
  parking_spaces: 0,
  floors: 0,
  area_sqm: 0,
  furnishing: "unfurnished",
  amenities: [],
  images: [],
  gallery: [],
  title_document_type: "c_of_o",
  title_document_url: null,
  landlord_id: null,
  agent_id: null,
};

export function StudioPropertyEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [form, setForm] = useState<PropertyPayload>(EMPTY_FORM);
  const [status, setStatus] = useState<PropertyStatus | undefined>();
  const [reviewNotes, setReviewNotes] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    propertiesApi.getDetail(id).then((prop) => {
      setStatus(prop.status);
      setReviewNotes(prop.review_notes ?? null);
      setForm({
        title: prop.title,
        summary: prop.summary,
        description: prop.description,
        listing_type: prop.listing_type,
        property_type: prop.property_type,
        price_ngn: prop.price_ngn,
        rent_period: prop.rent_period,
        agency_fee_ngn: prop.agency_fee_ngn,
        legal_fee_ngn: prop.legal_fee_ngn,
        caution_fee_ngn: prop.caution_fee_ngn,
        service_charge_ngn: prop.service_charge_ngn,
        state: prop.state,
        city: prop.city,
        area: prop.area,
        address: prop.address,
        latitude: prop.latitude ?? null,
        longitude: prop.longitude ?? null,
        bedrooms: prop.bedrooms,
        bathrooms: prop.bathrooms,
        toilets: prop.toilets,
        parking_spaces: prop.parking_spaces,
        floors: prop.floors,
        area_sqm: prop.area_sqm,
        furnishing: prop.furnishing,
        amenities: prop.amenities,
        images: prop.images,
        gallery: normalizePropertyGallery(prop.gallery, prop.images),
        title_document_type: prop.title_document_type,
        title_document_url: prop.title_document_url,
        landlord_id: prop.landlord_id,
        agent_id: prop.agent_id,
      });
    });
  }, [id]);

  function updateForm(patch: Partial<PropertyPayload>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  async function persist(submitForReview: boolean) {
    setError("");
    if (!form.title.trim()) {
      setError("Please enter a property headline.");
      return;
    }
    if (!form.state.trim()) {
      setError("Please search and select a Nigerian location (state is required).");
      return;
    }
    if (submitForReview && !(form.area.trim() || form.city.trim())) {
      setError("Please specify a neighborhood, area, or city before submitting for review.");
      return;
    }
    if (submitForReview && form.price_ngn <= 0) {
      setError("Please enter a valid price before submitting for review.");
      return;
    }

    const payload: PropertyPayload = {
      ...form,
      state: form.state.trim(),
      area: form.area.trim(),
      city: form.city.trim() || form.area.trim() || form.state.trim(),
      address: form.address.trim(),
    };

    setSaving(true);
    try {
      if (isEditing && id) {
        const updated = await propertiesApi.update(id, payload);
        if (submitForReview && ["draft", "changes_requested", "rejected"].includes(updated.status)) {
          await propertiesApi.submitForReview(id);
        }
      } else {
        await propertiesApi.create({ ...payload, submit_for_review: submitForReview });
      }
      navigate("/studio/properties");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save property");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        persist(false);
      }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            {isEditing ? "Edit Property Listing" : "New Property Draft"}
          </h1>
          <p className="text-sm text-ink-muted">
            Save privately as a draft or submit directly to the Admin Review Pipeline.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-xs font-medium text-ink hover:bg-stone"
          >
            <Save size={14} /> {isEditing ? "Save Changes" : "Save as Draft"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => persist(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-white hover:opacity-90"
          >
            <Send size={14} /> Submit for Review
          </button>
        </div>
      </div>

      <ReviewFeedbackBanner status={status} reviewNotes={reviewNotes} />
      {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs text-danger">{error}</p>}

      <PropertyBasicsSection form={form} onUpdate={updateForm} />
      <PropertyLocationPricingSection form={form} onUpdate={updateForm} />
      <PropertySpecsMediaSection form={form} onUpdate={updateForm} />
      <PropertyTitlePartnersSection form={form} onUpdate={updateForm} />
    </form>
  );
}
