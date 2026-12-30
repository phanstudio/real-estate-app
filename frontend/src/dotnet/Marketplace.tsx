import { useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../lib/auth-context";
import { apiRequest, buildQuery } from "../lib/api/client";
import { api, post } from "./api";
import type { Listing, Page } from "./contracts";
import {
  Feedback,
  Field,
  Pager,
  button,
  input,
  money,
  panel,
  secondary,
  useAction,
  useResource,
} from "./ui";
export function ListingCard({ property: p }: { property: Listing }) {
  return (
    <Link to={`/properties/${p.id}`} className="block space-y-2">
      <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-stone">
        {p.images[0] ? (
          <img
            className="h-full w-full object-cover"
            loading="lazy"
            src={p.images[0].url}
            alt={p.images[0].altText || p.title}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-muted">
            Photo coming soon
          </div>
        )}
      </div>
      <p className="text-xs uppercase tracking-wide text-ink-muted">
        {p.location.city} · {p.listingType === "sale" ? "For sale" : "For rent"}
      </p>
      <h2 className="font-semibold">{p.title}</h2>
      <p>
        {money(p.price, p.currency)}
        {p.rentPeriod && ` / ${p.rentPeriod === "yearly" ? "year" : "month"}`}
      </p>
      <p className="text-sm text-ink-muted">
        {p.bedrooms} beds · {p.bathrooms} baths · {p.areaSquareMetres} m²
      </p>
    </Link>
  );
}
export function Listings() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const query = {
    PageNumber: page,
    PageSize: 20,
    ListingType:
      params.get("listing_type") === "buy"
        ? "sale"
        : params.get("listing_type") || undefined,
    City: params.get("city") || params.get("q") || undefined,
    Region: params.get("state") || undefined,
    Neighborhood: params.get("area") || undefined,
    MinPrice: params.get("min_price") || undefined,
    MaxPrice: params.get("max_price") || undefined,
    PropertyType: params.get("property_type") || undefined,
    Bedrooms: params.get("bedrooms") || undefined,
    Sort: params.get("sort") || "newest",
    Currency: "NGN",
  };
  const rows = useResource<Page<Listing>>(`properties${buildQuery(query)}`),
    types = useResource<string[]>("property-types");
  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight">
        Find your next chapter.
      </h1>
      <form
        key={params.toString()}
        className={`${panel} grid gap-3 sm:grid-cols-3`}
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const next = new URLSearchParams();
          values.forEach((v, k) => {
            if (String(v)) next.set(k, String(v));
          });
          setParams(next);
        }}
      >
        <Field label="Buy or rent">
          <select
            className={input}
            name="listing_type"
            defaultValue={params.get("listing_type") ?? ""}
          >
            <option value="">All homes</option>
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
          </select>
        </Field>
        <Field label="City">
          <input
            className={input}
            name="city"
            defaultValue={query.City}
            placeholder="e.g. Lagos"
          />
        </Field>
        <button className={`${button} self-end`}>Search</button>
        <details className="sm:col-span-3">
          <summary className="cursor-pointer py-2 text-sm font-semibold">
            More filters
          </summary>
          <div className="grid gap-3 pt-3 sm:grid-cols-3">
            <Field label="Property type">
              <select
                className={input}
                name="property_type"
                defaultValue={query.PropertyType}
              >
                <option value="">All types</option>
                {types.data?.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Bedrooms">
              <input
                className={input}
                name="bedrooms"
                type="number"
                min="0"
                defaultValue={query.Bedrooms}
              />
            </Field>
            <Field label="Minimum price (NGN)">
              <input
                className={input}
                name="min_price"
                type="number"
                min="0"
                defaultValue={query.MinPrice}
              />
            </Field>
            <Field label="Maximum price (NGN)">
              <input
                className={input}
                name="max_price"
                type="number"
                min="0"
                defaultValue={query.MaxPrice}
              />
            </Field>
            <Field label="Sort">
              <select name="sort" className={input} defaultValue={query.Sort}>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </Field>
          </div>
        </details>
      </form>
      <Feedback error={rows.error} />
      {rows.loading && <p role="status">Loading homes…</p>}
      {rows.data && (
        <>
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {rows.data.items.map((p) => (
              <ListingCard key={p.id} property={p} />
            ))}
          </div>
          {!rows.data.items.length && <p>No homes match these filters.</p>}
          <Pager
            page={page}
            total={rows.data.total}
            pageSize={20}
            onPage={(p) => {
              const next = new URLSearchParams(params);
              next.set("page", String(p));
              setParams(next);
            }}
          />
        </>
      )}
    </section>
  );
}
export function PropertyDetail() {
  const { slug = "" } = useParams(),
    navigate = useNavigate(),
    { user, hasPermission } = useAuth();
  const item = useResource<Listing>(`properties/${encodeURIComponent(slug)}`),
    action = useAction();
  const [scheduled, setScheduled] = useState(""),
    [message, setMessage] = useState("");
  const key = useRef<{ schedule: string; value: string } | null>(null);
  const [contact, setContact] = useState<{
    displayName: string;
    email?: string;
    phone?: string;
  } | null>(null);
  if (item.loading) return <p className="p-8">Loading property…</p>;
  if (!item.data)
    return (
      <div className="p-8">
        <Feedback error={item.error} />
        <Link to="/properties">Browse homes</Link>
      </div>
    );
  const p = item.data;
  return (
    <article className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <Link to="/properties">← Browse homes</Link>
      <h1 className="text-3xl font-semibold sm:text-4xl">{p.title}</h1>
      <p className="text-ink-muted">
        {[p.location.neighborhood, p.location.city, p.location.region]
          .filter(Boolean)
          .join(", ")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {p.images.map((i) => (
          <img
            key={i.id}
            src={i.url}
            alt={i.altText || p.title}
            className="aspect-[4/3] w-full rounded-2xl object-cover"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <div className={panel}>
            <h2 className="text-2xl font-semibold">
              {money(p.price, p.currency)}
              {p.rentPeriod &&
                ` / ${p.rentPeriod === "yearly" ? "year" : "month"}`}
            </h2>
            <p className="my-3">
              {p.bedrooms} bedrooms · {p.bathrooms} bathrooms ·{" "}
              {p.areaSquareMetres} m²
            </p>
            <p className="whitespace-pre-wrap leading-relaxed">
              {p.description}
            </p>
            {p.location.streetAddress && (
              <p className="mt-4">{p.location.streetAddress}</p>
            )}
            {p.location.approximate && (
              <p className="mt-3 text-sm text-ink-muted">
                The displayed location is approximate.
              </p>
            )}
          </div>
          <button
            className={secondary}
            disabled={action.busy}
            onClick={() => {
              if (!user) {
                navigate("/login", { state: { from: `/properties/${p.id}` } });
                return;
              }
              void action.run(async () => {
                await apiRequest(`/api/v1/me/favorites/${p.id}`, {
                  method: "PUT",
                });
                action.setNotice("Saved to your account.");
              });
            }}
          >
            Save home
          </button>
          <div className={panel}>
            <h2 className="mb-3 text-xl font-semibold">Contact advertiser</h2>
            <button
              className={secondary}
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  setContact(
                    await apiRequest(`/api/v1/properties/${p.id}/contact`),
                  );
                })
              }
            >
              Show contact details
            </button>
            {contact && (
              <div className="mt-3">
                <p>{contact.displayName}</p>
                {contact.email && <p>{contact.email}</p>}
                {contact.phone && <p>{contact.phone}</p>}
                {!contact.email && !contact.phone && (
                  <p>Send an enquiry to contact this advertiser.</p>
                )}
              </div>
            )}
            {user ? (
              <form
                className="mt-4 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action.run(async () => {
                    await post(`properties/${p.id}/inquiries`, { message });
                    navigate("/messages");
                  });
                }}
              >
                <Field label="Your enquiry">
                  <textarea
                    className={input}
                    required
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </Field>
                <button className={button} disabled={action.busy}>
                  Send enquiry
                </button>
              </form>
            ) : (
              <Link
                className="mt-3 block underline"
                to="/login"
                state={{ from: `/properties/${p.id}` }}
              >
                Sign in to send an enquiry
              </Link>
            )}
          </div>
        </div>
        <aside className={`${panel} h-fit space-y-4`}>
          <h2 className="text-xl font-semibold">Book an inspection</h2>
          {p.inspection ? (
            <>
              <p>{money(p.inspection.fee, p.inspection.currency)}</p>
              <p className="whitespace-pre-wrap text-sm">
                {p.inspection.rules}
              </p>
              <p className="text-sm text-ink-muted">
                Request a time. The advertiser has up to 24 hours to respond.
                Payment is requested after acceptance. Pending requests cannot
                be manually cancelled.
              </p>
              {!user ? (
                <Link
                  className={button}
                  to="/login"
                  state={{ from: `/properties/${p.id}` }}
                >
                  Sign in to book
                </Link>
              ) : hasPermission("inspections.book") ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void action.run(async () => {
                      const date = new Date(scheduled);
                      if (
                        !Number.isFinite(date.getTime()) ||
                        date.getTime() <= Date.now()
                      )
                        throw new Error("Choose a future date and time.");
                      const iso = date.toISOString();
                      if (key.current?.schedule !== iso)
                        key.current = {
                          schedule: iso,
                          value: crypto.randomUUID(),
                        };
                      await api.book(p.id, iso, key.current.value);
                      navigate("/bookings");
                    });
                  }}
                >
                  <Field label="Date and time (your local timezone)">
                    <input
                      className={input}
                      type="datetime-local"
                      required
                      value={scheduled}
                      onChange={(e) => setScheduled(e.target.value)}
                    />
                  </Field>
                  <button className={button} disabled={action.busy}>
                    Request inspection
                  </button>
                </form>
              ) : (
                <p>
                  Inspection requests are available to buyer and tenant
                  accounts.
                </p>
              )}
            </>
          ) : (
            <p>Inspections are not offered for this property.</p>
          )}
        </aside>
      </div>
      <Feedback error={action.error} notice={action.notice} />
    </article>
  );
}
