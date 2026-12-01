import { useEffect, useState } from "react";
import { CheckCircle2, MapPin } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { FeeBreakdownCard, NairaPrice, StatusPill, TitleBadge } from "../../components/ui";
import { BookInspectionModal, MakeOfferModal } from "../../features/deals";
import {
  MortgageEstimatorCard,
  PartnerContactCard,
  PhotoLightboxModal,
  PropertyBentoGallery,
} from "../../features/marketplace";
import { inquiriesApi, propertiesApi } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import type { PropertyDetail } from "../../types";

export function PropertyDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!slug) return;
    propertiesApi.getDetail(slug, true).then(setProperty).catch(() => setProperty(null));
  }, [slug]);

  if (!property) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-ink-muted">
        Loading property architecture...
      </div>
    );
  }

  async function handleStartChat() {
    if (!user) return navigate("/login", { state: { from: `/properties/${property?.slug}` } });
    if (!property) return;
    const thread = await inquiriesApi.startOrGet(
      property.id,
      `Hi, I would like more information about ${property.title}.`,
    );
    navigate(`/messages?thread=${thread.id}`);
  }

  const canTransact = property.status === "published" || property.status === "reserved";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {toast && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <CheckCircle2 size={15} /> {toast}
        </div>
      )}

      <PropertyBentoGallery
        title={property.title}
        images={property.images}
        onOpenLightbox={(i = 0) => setLightboxIdx(i)}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={property.status} />
                <TitleBadge docType={property.title_document_type} verified={property.title_verified} />
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
                {property.title}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                <MapPin size={14} /> {property.address || `${property.area}, ${property.city}, ${property.state}`}
              </p>
            </div>
            <NairaPrice
              amount={property.price_ngn}
              period={property.rent_period}
              className="text-3xl font-bold"
            />
          </div>

          <div className="flex flex-wrap gap-6 border-b border-line pb-6 text-sm text-ink-muted">
            {property.area_sqm > 0 && (
              <span>
                <strong className="font-mono text-xl text-ink">{property.area_sqm}</strong> m²
              </span>
            )}
            <span>
              <strong className="font-mono text-xl text-ink">{property.floors}</strong> floors
            </span>
            <span>
              <strong className="font-mono text-xl text-ink">{property.bedrooms}</strong> beds
            </span>
            <span>
              <strong className="font-mono text-xl text-ink">{property.bathrooms}</strong> baths
            </span>
            <span>
              <strong className="font-mono text-xl text-ink">{property.parking_spaces}</strong> parking
            </span>
          </div>

          <div>
            <h2 className="text-base font-semibold text-ink">Architectural Overview</h2>
            <p className="mt-2 leading-relaxed text-ink-muted">
              {property.description || property.summary}
            </p>
          </div>

          {property.amenities.length > 0 && (
            <div>
              <h2 className="mb-3 text-base font-semibold text-ink">Amenities & Infrastructure</h2>
              <div className="flex flex-wrap gap-2">
                {property.amenities.map((a) => (
                  <span
                    key={a}
                    className="rounded-full border border-line bg-stone px-3.5 py-1.5 text-xs font-medium text-ink"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          <FeeBreakdownCard
            baseAmount={property.price_ngn}
            agencyFee={property.agency_fee_ngn}
            legalFee={property.legal_fee_ngn}
            cautionFee={property.caution_fee_ngn}
            serviceCharge={property.service_charge_ngn}
          />
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <PartnerContactCard
            property={property}
            canTransact={canTransact}
            onMakeOffer={() => {
              if (!user) return navigate("/login", { state: { from: `/properties/${property.slug}` } });
              if (!hasPermission("offers.create")) {
                setToast("Only Customer or Admin accounts can place offers on listings.");
                return;
              }
              setOfferOpen(true);
            }}
            onBookInspection={() => {
              if (!user) return navigate("/login", { state: { from: `/properties/${property.slug}` } });
              if (!hasPermission("inspections.book")) {
                setToast("Switch to a Customer account to book an inspection.");
                return;
              }
              setInspectOpen(true);
            }}
            onStartChat={handleStartChat}
          />
          {property.listing_type === "buy" && (
            <MortgageEstimatorCard priceNgn={property.price_ngn} />
          )}
        </aside>
      </div>

      <PhotoLightboxModal
        open={lightboxIdx !== null}
        images={property.images}
        index={lightboxIdx ?? 0}
        onIndexChange={setLightboxIdx}
        onClose={() => setLightboxIdx(null)}
      />
      <MakeOfferModal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        property={property}
        onSuccess={() => setToast("Offer submitted! Track it inside your Customer Portal.")}
      />
      <BookInspectionModal
        open={inspectOpen}
        onClose={() => setInspectOpen(false)}
        property={property}
        onSuccess={() => setToast("Inspection request sent to the representative.")}
      />
    </div>
  );
}
