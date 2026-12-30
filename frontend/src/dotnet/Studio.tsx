import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../lib/api/client";
import { patch, post, remove, uploadFile } from "./api";
import type { AppConfig, Image, Listing, Lookup, Page } from "./contracts";
import {
  Feedback,
  Field,
  Pager,
  Workspace,
  button,
  input,
  money,
  panel,
  secondary,
  useAction,
  useResource,
} from "./ui";
interface Document {
  id: string;
  status: string;
  reviewReason?: string;
}
export function Studio() {
  const [page, setPage] = useState(1),
    [status, setStatus] = useState("");
  const rows = useResource<Page<Listing>>(
      `advertiser/properties?PageNumber=${page}&PageSize=20${status ? `&status=${status}` : ""}`,
    ),
    action = useAction();
  return (
    <Workspace title="Your properties">
      <div className="flex flex-wrap gap-3">
        <Link className={button} to="/studio/properties/new">
          Add a property
        </Link>
        <Link className={secondary} to="/bookings">
          Inspection requests
        </Link>
        <select
          aria-label="Property status"
          className={input + " max-w-xs"}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {["draft", "pending_review", "published", "rejected", "closed"].map(
            (s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ),
          )}
        </select>
      </div>
      <Feedback error={rows.error || action.error} />
      {rows.loading && <p>Loading properties…</p>}
      <div className="space-y-4">
        {rows.data?.items.map((p) => (
          <article key={p.id} className={`${panel} space-y-3`}>
            <h2 className="text-xl font-semibold">{p.title}</h2>
            <p>
              {money(p.price, p.currency)} · {p.status.replaceAll("_", " ")}
            </p>
            {p.reviewReason && <p>Review: {p.reviewReason}</p>}
            <div className="flex flex-wrap gap-3">
              <Link
                className={secondary}
                to={`/studio/properties/${p.id}/edit`}
              >
                {["draft", "rejected"].includes(p.status)
                  ? "Edit / upload media"
                  : "View listing"}
              </Link>
              {["draft", "rejected"].includes(p.status) && (
                <button
                  className={button}
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await post(`advertiser/properties/${p.id}/submit`);
                      rows.reload();
                    })
                  }
                >
                  Submit for review
                </button>
              )}
              {p.status !== "closed" && (
                <button
                  className={secondary}
                  disabled={action.busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Close this listing? It will no longer appear in public search.",
                      )
                    )
                      void action.run(async () => {
                        await post(`advertiser/properties/${p.id}/close`);
                        rows.reload();
                      });
                  }}
                >
                  Close listing
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
      {rows.data && (
        <Pager
          page={page}
          total={rows.data.total}
          pageSize={20}
          onPage={setPage}
        />
      )}
    </Workspace>
  );
}
export function PropertyEditor() {
  const { id } = useParams(),
    navigate = useNavigate();
  const item = useResource<Listing>(id ? `advertiser/properties/${id}` : null),
    types = useResource<string[]>("property-types"),
    amenities = useResource<Lookup[]>("amenities"),
    config = useResource<AppConfig>("app/config"),
    action = useAction();
  const images = useResource<Image[]>(
      id ? `advertiser/properties/${id}/images` : null,
    ),
    documents = useResource<Page<Document>>(
      id ? `advertiser/properties/${id}/documents?PageSize=100` : null,
    );
  const p = item.data,
    editable = !p || ["draft", "rejected"].includes(p.status);
  if (id && item.loading)
    return (
      <Workspace title="Property">
        <p>Loading…</p>
      </Workspace>
    );
  if (id && !p)
    return (
      <Workspace title="Property">
        <Feedback error={item.error} />
      </Workspace>
    );
  return (
    <Workspace title={id ? "Property details" : "Add a property"}>
      <Feedback
        error={action.error || types.error || amenities.error}
        notice={action.notice}
      />
      {!editable && (
        <p>
          This listing is {p?.status.replaceAll("_", " ")}. Only drafts and
          rejected listings can be edited.
        </p>
      )}
      <form
        key={p?.version ?? "new"}
        className={`${panel} space-y-5`}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void action.run(async () => {
            const text = (k: string) => String(d.get(k) ?? ""),
              num = (k: string) => Number(d.get(k));
            const payload = {
              title: text("title"),
              description: text("description"),
              propertyType: text("propertyType"),
              listingType: text("listingType"),
              price: num("price"),
              currency: text("currency"),
              rentPeriod:
                text("listingType") === "rent" ? text("rentPeriod") : null,
              bedrooms: num("bedrooms"),
              bathrooms: num("bathrooms"),
              areaSquareMetres: num("areaSquareMetres"),
              location: {
                country: "NG",
                region: text("region"),
                city: text("city"),
                neighborhood: text("neighborhood"),
                streetAddress: text("streetAddress") || null,
                latitude: text("latitude") ? num("latitude") : null,
                longitude: text("longitude") ? num("longitude") : null,
                discloseExactAddress: d.has("discloseExactAddress"),
              },
              amenityIds: d.getAll("amenities"),
              inspection: d.has("inspection")
                ? {
                    fee: num("inspectionFee"),
                    currency: text("currency"),
                    rules: text("rules"),
                  }
                : null,
            };
            const result = id
              ? await patch<Listing>(`advertiser/properties/${id}`, payload)
              : await post<Listing>("advertiser/properties", payload);
            if (!id)
              navigate(`/studio/properties/${result.id}/edit`, {
                replace: true,
              });
            else item.reload();
            action.setNotice(
              "Property saved. Upload photos, then submit for review.",
            );
          });
        }}
      >
        <fieldset disabled={!editable || action.busy} className="space-y-5">
          <Field label="Title">
            <input
              className={input}
              name="title"
              required
              maxLength={160}
              defaultValue={p?.title}
            />
          </Field>
          <Field label="Description">
            <textarea
              className={input}
              name="description"
              rows={5}
              required
              maxLength={10000}
              defaultValue={p?.description}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Listing type">
              <select
                className={input}
                name="listingType"
                defaultValue={p?.listingType ?? "rent"}
              >
                <option value="rent">Rent</option>
                <option value="sale">Sale</option>
              </select>
            </Field>
            <Field label="Property type">
              <select
                className={input}
                name="propertyType"
                required
                defaultValue={p?.propertyType}
              >
                <option value="">Choose type</option>
                {types.data?.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Currency">
              <select
                className={input}
                name="currency"
                defaultValue={p?.currency ?? "NGN"}
              >
                {(config.data?.currencies ?? ["NGN"]).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Price">
              <input
                className={input}
                name="price"
                type="number"
                step="0.01"
                min="0.01"
                required
                defaultValue={p?.price}
              />
            </Field>
            <Field label="Rent period (rentals)">
              <select
                className={input}
                name="rentPeriod"
                defaultValue={p?.rentPeriod ?? "yearly"}
              >
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
              </select>
            </Field>
            {["bedrooms", "bathrooms", "areaSquareMetres"].map((k) => (
              <Field key={k} label={k === "areaSquareMetres" ? "Area (m²)" : k}>
                <input
                  className={input}
                  name={k}
                  type="number"
                  min="0"
                  step={k === "areaSquareMetres" ? "0.01" : "1"}
                  required
                  defaultValue={
                    p?.[k as "bedrooms" | "bathrooms" | "areaSquareMetres"] ?? 0
                  }
                />
              </Field>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["region", "State / region"],
              ["city", "City"],
              ["neighborhood", "Neighbourhood"],
              ["streetAddress", "Street address"],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <input
                  className={input}
                  name={key}
                  required={["region", "city"].includes(key)}
                  defaultValue={
                    p?.location[
                      key as
                        "region" | "city" | "neighborhood" | "streetAddress"
                    ] ?? ""
                  }
                />
              </Field>
            ))}
            <Field label="Latitude">
              <input
                className={input}
                name="latitude"
                type="number"
                step="any"
                min="-90"
                max="90"
                defaultValue={p?.location.mapPoint?.latitude}
              />
            </Field>
            <Field label="Longitude">
              <input
                className={input}
                name="longitude"
                type="number"
                step="any"
                min="-180"
                max="180"
                defaultValue={p?.location.mapPoint?.longitude}
              />
            </Field>
          </div>
          <p className="text-sm text-ink-muted">
            Coordinates are required before submitting for review.
          </p>
          <label className="block">
            <input
              type="checkbox"
              name="discloseExactAddress"
              defaultChecked={p ? !p.location.approximate : false}
            />{" "}
            Show the exact address publicly
          </label>
          <fieldset>
            <legend className="mb-2 font-semibold">Amenities</legend>
            <div className="flex flex-wrap gap-4">
              {amenities.data?.map((a) => (
                <label key={a.id}>
                  <input
                    name="amenities"
                    type="checkbox"
                    value={a.id}
                    defaultChecked={p?.amenityIds.includes(a.id)}
                  />{" "}
                  {a.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="font-semibold">Inspection settings</legend>
            <label className="block">
              <input
                type="checkbox"
                name="inspection"
                defaultChecked={!!p?.inspection}
              />{" "}
              Offer inspections
            </label>
            <Field label="Inspection fee (0 for free)">
              <input
                className={input}
                name="inspectionFee"
                type="number"
                min="0"
                step="0.01"
                defaultValue={p?.inspection?.fee ?? 0}
              />
            </Field>
            <Field label="Inspection rules">
              <textarea
                className={input}
                name="rules"
                maxLength={2000}
                defaultValue={p?.inspection?.rules ?? ""}
              />
            </Field>
          </fieldset>
          <button className={button} disabled={!editable || action.busy}>
            Save property
          </button>
        </fieldset>
      </form>
      {id && (
        <section className={`${panel} space-y-4`}>
          <h2 className="text-xl font-semibold">Photos and documents</h2>
          <Feedback error={images.error || documents.error} />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {images.data?.map((i) => (
              <div key={i.id}>
                <img
                  className="aspect-square rounded-xl object-cover"
                  src={i.url}
                  alt={i.altText}
                />
                {editable && (
                  <button
                    className={secondary}
                    disabled={action.busy}
                    onClick={() =>
                      void action.run(async () => {
                        await remove(
                          `advertiser/properties/${id}/images/${i.id}`,
                        );
                        images.reload();
                      })
                    }
                  >
                    Remove photo
                  </button>
                )}
              </div>
            ))}
          </div>
          {documents.data?.items.map((d) => (
            <div key={d.id} className="flex gap-3">
              <span>Document · {d.status}</span>
              <button
                className="underline"
                onClick={() =>
                  void action.run(async () => {
                    const { url } = await apiRequest<{ url: string }>(
                      `/api/v1/property-documents/${d.id}/download-url`,
                    );
                    const target = new URL(url);
                    if (target.protocol !== "https:")
                      throw new Error("Invalid document URL");
                    window.open(target.href, "_blank", "noopener,noreferrer");
                  })
                }
              >
                Open document
              </button>
            </div>
          ))}
          {editable && (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  d = new FormData(form),
                  file = d.get("file") as File;
                void action.run(async () => {
                  if (!file?.size) throw new Error("Select a file.");
                  await uploadFile(id, file, d.get("kind") === "documents");
                  form.reset();
                  images.reload();
                  documents.reload();
                  action.setNotice("Upload complete.");
                });
              }}
            >
              <Field label="Upload type">
                <select className={input} name="kind">
                  <option value="images">
                    Photo (JPEG, PNG, WebP; max 10 MB)
                  </option>
                  <option value="documents">
                    Document (PDF, JPEG, PNG; max 20 MB)
                  </option>
                </select>
              </Field>
              <Field label="File">
                <input
                  className={input}
                  type="file"
                  name="file"
                  required
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                />
              </Field>
              <button className={button} disabled={action.busy}>
                Upload
              </button>
            </form>
          )}
        </section>
      )}
    </Workspace>
  );
}
