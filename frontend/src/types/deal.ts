import type { UserSummary } from "./auth";

export interface PropertyTiny {
  id: string;
  slug: string;
  title: string;
  listing_type: string;
  property_type: string;
  state: string;
  city: string;
  area: string;
  price_ngn: number;
  status: string;
  cover_image?: string | null;
}

export type OfferStatus =
  | "submitted"
  | "accepted"
  | "payment_pending_verification"
  | "completed"
  | "declined"
  | "cancelled";

export type DealType = "purchase" | "rental" | "shortlet";
export type PaymentMethod = "bank_transfer" | "escrow" | "cheque" | "cash_receipt";

export interface Offer {
  id: string;
  property_id: string;
  customer_id: string;
  deal_type: DealType;
  offered_amount_ngn: number;
  message: string;
  payment_reference_note: string;
  proof_url?: string | null;
  status: OfferStatus;
  marked_paid_by_id?: string | null;
  created_at: string;
  updated_at: string;
  property?: PropertyTiny | null;
  customer?: UserSummary | null;
  landlord?: UserSummary | null;
  agent?: UserSummary | null;
}

export interface Transaction {
  id: string;
  reference_code: string;
  property_id: string;
  offer_id?: string | null;
  buyer_id: string;
  landlord_id?: string | null;
  agent_id?: string | null;
  confirmed_by_admin_id: string;
  transaction_type: DealType;
  base_amount_ngn: number;
  agency_fee_ngn: number;
  legal_fee_ngn: number;
  caution_fee_ngn: number;
  service_charge_ngn: number;
  total_paid_ngn: number;
  payment_method: PaymentMethod;
  payment_reference: string;
  notes: string;
  closed_at: string;
  property?: PropertyTiny | null;
  buyer?: UserSummary | null;
  landlord?: UserSummary | null;
  agent?: UserSummary | null;
  confirmed_by_admin?: UserSummary | null;
}

export type InspectionMode = "in_person" | "video_call";
export type InspectionStatus = "requested" | "confirmed" | "completed" | "cancelled";

export interface Inspection {
  id: string;
  property_id: string;
  customer_id: string;
  host_id: string;
  scheduled_at: string;
  mode: InspectionMode;
  status: InspectionStatus;
  notes: string;
  created_at: string;
  property?: PropertyTiny | null;
  customer?: UserSummary | null;
  host?: UserSummary | null;
}
