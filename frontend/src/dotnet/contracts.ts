export interface Page<T> {
  items: T[];
  total: number;
  pageNumber: number;
  pageSize: number;
}
export interface User {
  id: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  suspended: boolean;
  roles: string[];
}
export interface Profile {
  id: string;
  displayName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  shareEmail: boolean;
  sharePhone: boolean;
}
export interface Image {
  id: string;
  url: string;
  sortOrder: number;
  altText: string;
}
export interface Inspection {
  fee: number;
  currency: string;
  rules: string;
}
export interface Listing {
  id: string;
  ownerId?: string;
  title: string;
  description: string;
  propertyType: string;
  listingType: "sale" | "rent";
  price: number;
  currency: string;
  rentPeriod: "monthly" | "yearly" | null;
  bedrooms: number;
  bathrooms: number;
  areaSquareMetres: number;
  status: "draft" | "pending_review" | "published" | "rejected" | "closed";
  publishedAt: string | null;
  location: {
    country: string;
    region: string;
    city: string;
    neighborhood: string;
    streetAddress: string | null;
    mapPoint: { latitude: number; longitude: number } | null;
    approximate: boolean;
  };
  images: Image[];
  amenityIds: string[];
  version: string;
  reviewReason?: string;
  inspection: Inspection | null;
  inspectionAvailable: boolean;
}
export interface Booking {
  id: string;
  propertyId: string;
  scheduledAt: string;
  expiresAt: string;
  status:
    | "pending_advertiser"
    | "awaiting_payment"
    | "confirmed"
    | "declined"
    | "expired"
    | "payment_review";
  amountMinor: number;
  currency: string;
  rules: string;
}
export interface Notification {
  id: string;
  kind: string;
  targetId: string;
  createdAt: string;
  readAt: string | null;
}
export interface Conversation {
  id: string;
  inquiryId: string;
  clientId: string;
  advertiserId: string;
}
export interface Message {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}
export interface Lookup {
  id: string;
  name: string;
}
export interface AppConfig {
  apiVersion: string;
  accountRoles: string[];
  features: { paidPromotions: boolean; messaging: boolean; favorites: boolean };
  currencies: string[];
  kycRequiredRoles: string[];
}
