import { apiRequest, buildQuery } from "../lib/api/client";
import type {
  Booking,
  Listing,
  Page,
  Lookup,
  AppConfig,
  Conversation,
  Message,
} from "./contracts";
export const get = <T>(path: string) => apiRequest<T>(`/api/v1/${path}`);
export const post = <T = void>(path: string, body?: unknown, key?: string) =>
  apiRequest<T>(`/api/v1/${path}`, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: key ? { "Idempotency-Key": key } : undefined,
  });
export const patch = <T>(path: string, body: unknown) =>
  apiRequest<T>(`/api/v1/${path}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
export const remove = (path: string) =>
  apiRequest<void>(`/api/v1/${path}`, { method: "DELETE" });
export const api = {
  config: () => get<AppConfig>("app/config"),
  types: () => get<string[]>("property-types"),
  amenities: () => get<Lookup[]>("amenities"),
  listings: (
    query: Record<string, string | number | boolean | undefined> = {},
  ) => get<Page<Listing>>(`properties${buildQuery(query)}`),
  listing: (id: string) => get<Listing>(`properties/${id}`),
  bookings: (advertiser: boolean, page = 1) =>
    get<Page<Booking>>(
      `${advertiser ? "advertiser" : "me"}/inspections?PageNumber=${page}&PageSize=20`,
    ),
  book: (propertyId: string, scheduledAt: string, key: string) =>
    post<Booking>(`properties/${propertyId}/inspections`, { scheduledAt }, key),
  decide: (id: string, accept: boolean) =>
    post<Booking>(
      `advertiser/inspections/${id}/${accept ? "accept" : "decline"}`,
    ),
  checkout: (id: string) =>
    post<{ reference: string; url: string }>(`me/inspections/${id}/checkout`),
  conversations: (page = 1) =>
    get<Page<Conversation>>(`conversations?PageNumber=${page}&PageSize=20`),
  messages: (id: string, page = 1) =>
    get<Page<Message>>(
      `conversations/${id}/messages?PageNumber=${page}&PageSize=50`,
    ),
  send: (id: string, message: string) =>
    post<Message>(`conversations/${id}/messages`, { message }),
};
export async function uploadFile(
  propertyId: string,
  file: File,
  document = false,
) {
  const base = `advertiser/properties/${propertyId}/${document ? "documents" : "images"}`;
  const intent = await post<{
    uploadId: string;
    url: string;
    contentType: string;
  }>(`${base}/upload-url`, { contentType: file.type, size: file.size });
  // Signed URLs go directly to R2; never send the API bearer token to object storage.
  const signed = new URL(intent.url);
  const proxy = import.meta.env.VITE_STORAGE_PROXY as string | undefined;
  if (
    proxy &&
    signed.hostname !==
      "1ac23b5238a7e0a64e0e43e1d195c56a.r2.cloudflarestorage.com"
  )
    throw new Error("Unexpected storage host.");
  const target = proxy
    ? `${proxy}${signed.pathname}${signed.search}`
    : signed.href;
  const result = await fetch(target, {
    method: "PUT",
    headers: { "Content-Type": intent.contentType },
    body: file,
    signal: AbortSignal.timeout(120000),
  });
  if (!result.ok)
    throw new Error(
      "Upload failed. Please retry; if this persists, check bucket CORS.",
    );
  return post<string>(`${base}/complete`, {
    uploadId: intent.uploadId,
    sortOrder: 0,
    altText: document ? "" : file.name.slice(0, 300),
  });
}
