import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAuth } from "../lib/auth-context";
import { apiRequest } from "../lib/api/client";
import { api, patch, post } from "./api";
import type {
  AppConfig,
  Booking,
  Conversation,
  Listing,
  Message,
  Notification,
  Page,
  Profile,
  User,
} from "./contracts";
import { ListingCard } from "./Marketplace";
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
export function Authentication({ register = false }: { register?: boolean }) {
  const { login, register: signup } = useAuth(),
    navigate = useNavigate(),
    location = useLocation(),
    [params] = useSearchParams(),
    action = useAction();
  const [recovery, setRecovery] = useState(false);
  const roleParam = params.get("role");
  return (
    <section className="mx-auto max-w-lg space-y-6 px-4 py-12">
      <h1 className="text-3xl font-semibold">
        {recovery
          ? "Reset your password"
          : register
            ? "Welcome to JajaRent"
            : "Welcome back"}
      </h1>
      <p className="text-sm text-ink-muted">
        Use the same account on the website and mobile app.
      </p>
      <form
        className={`${panel} space-y-4`}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void action.run(async () => {
            const email = String(d.get("email")),
              password = String(d.get("password") ?? "");
            if (recovery) {
              await post("auth/password/forgot", { identifier: email });
              action.setNotice(
                "If this account is eligible, recovery instructions will be sent.",
              );
              return;
            }
            const user = register
              ? await signup({
                  email,
                  password,
                  name: String(d.get("name")),
                  phone: String(d.get("phone") || ""),
                  role: String(d.get("role")) as
                    "customer" | "landlord" | "agent",
                })
              : await login(email, password);
            const from = (location.state as { from?: string } | null)?.from;
            navigate(
              from?.startsWith("/") &&
                !from.startsWith("//") &&
                !from.includes("\\")
                ? from
                : user.home_route,
              { replace: true },
            );
          });
        }}
      >
        {register && (
          <>
            <Field label="Name">
              <input
                name="name"
                className={input}
                required
                maxLength={100}
                autoComplete="name"
              />
            </Field>
            <Field label="I’m here as">
              <select
                name="role"
                className={input}
                defaultValue={
                  roleParam === "agent" || roleParam === "landlord"
                    ? roleParam
                    : "customer"
                }
              >
                <option value="customer">Buyer / Tenant</option>
                <option value="landlord">Landlord</option>
                <option value="agent">Agent</option>
              </select>
            </Field>
            <Field label="Phone (optional, international format)">
              <input
                name="phone"
                type="tel"
                className={input}
                placeholder="+234…"
                pattern="\+[1-9][0-9]{7,14}"
                autoComplete="tel"
              />
            </Field>
          </>
        )}
        <Field label="Email">
          <input
            name="email"
            type="email"
            className={input}
            required
            autoComplete="email"
          />
        </Field>
        {!recovery && (
          <Field label="Password">
            <input
              name="password"
              aria-label="Password"
              className={input}
              type="password"
              required
              minLength={register ? 12 : undefined}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
            />
            {register && (
              <span className="text-xs text-ink-muted">
                At least 12 characters, including upper and lowercase letters, a
                number and a symbol.
              </span>
            )}
          </Field>
        )}
        <Feedback error={action.error} notice={action.notice} />
        <button disabled={action.busy} className={`${button} w-full`}>
          {action.busy
            ? "Please wait…"
            : recovery
              ? "Send recovery instructions"
              : register
                ? "Create account"
                : "Sign in"}
        </button>
      </form>
      <div className="flex justify-between text-sm">
        <Link to={register ? "/login" : "/register"}>
          {register ? "Already have an account? Sign in" : "Create an account"}
        </Link>
        {!register && (
          <button onClick={() => setRecovery((v) => !v)}>
            {recovery ? "Back to sign in" : "Forgot password?"}
          </button>
        )}
      </div>
    </section>
  );
}
export function Account() {
  const { user, hasPermission } = useAuth();
  return (
    <Workspace title={`Hello, ${user?.name ?? "there"}`}>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["/bookings", "Your inspections", "Track requests and payments"],
          ["/saved", "Saved homes", "Continue your search"],
          ["/messages", "Messages", "Talk to advertisers"],
        ].map(([url, title, body]) => (
          <Link key={url} className={panel} to={url}>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-ink-muted">{body}</p>
          </Link>
        ))}
      </div>
      {hasPermission("dashboard.uploader") && (
        <Link className={button} to="/studio">
          Manage your properties
        </Link>
      )}
    </Workspace>
  );
}
export function Bookings() {
  const { hasPermission } = useAuth();
  const canAdvertise = hasPermission("inspections.manage");
  const [advertiser, setAdvertiser] = useState(canAdvertise),
    [page, setPage] = useState(1);
  const rows = useResource<Page<Booking>>(
      `${advertiser ? "advertiser" : "me"}/inspections?PageNumber=${page}&PageSize=20`,
    ),
    config = useResource<AppConfig>("app/config"),
    action = useAction();
  return (
    <Workspace title="Inspections">
      {canAdvertise && (
        <div className="flex gap-3">
          <button
            className={advertiser ? button : secondary}
            onClick={() => {
              setAdvertiser(true);
              setPage(1);
            }}
          >
            Incoming requests
          </button>
          <button
            className={!advertiser ? button : secondary}
            onClick={() => {
              setAdvertiser(false);
              setPage(1);
            }}
          >
            My requests
          </button>
        </div>
      )}
      <Feedback error={action.error || rows.error} />
      {rows.loading && <p>Loading inspections…</p>}
      <div className="space-y-4">
        {rows.data?.items.map((b) => (
          <article key={b.id} className={`${panel} space-y-3`}>
            <Link className="underline" to={`/properties/${b.propertyId}`}>
              View property
            </Link>
            <h2 className="text-xl font-semibold">
              {new Date(b.scheduledAt).toLocaleString()}
            </h2>
            <p className="capitalize">{b.status.replaceAll("_", " ")}</p>
            <p>{money(b.amountMinor / 100, b.currency)}</p>
            <p className="whitespace-pre-wrap text-sm">{b.rules}</p>
            {["pending_advertiser", "awaiting_payment"].includes(b.status) && (
              <p className="text-sm">
                Respond / pay before {new Date(b.expiresAt).toLocaleString()}
              </p>
            )}
            {advertiser && b.status === "pending_advertiser" && (
              <div className="flex gap-3">
                <button
                  className={button}
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await api.decide(b.id, true);
                      rows.reload();
                    })
                  }
                >
                  Accept
                </button>
                <button
                  className={secondary}
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      await api.decide(b.id, false);
                      rows.reload();
                    })
                  }
                >
                  Decline
                </button>
              </div>
            )}
            {!advertiser &&
              b.status === "awaiting_payment" &&
              (config.data?.features.paidPromotions ? (
                <button
                  className={button}
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(async () => {
                      const checkout = await api.checkout(b.id);
                      const url = new URL(checkout.url);
                      if (
                        url.protocol !== "https:" ||
                        !(
                          url.hostname === "checkout.paystack.com" ||
                          url.hostname.endsWith(".paystack.com")
                        )
                      )
                        throw new Error("Invalid checkout address returned.");
                      window.location.assign(url.href);
                    })
                  }
                >
                  Pay inspection fee
                </button>
              ) : (
                <p>
                  Payments are not enabled yet. Contact support before this
                  request expires.
                </p>
              ))}
            {b.status === "payment_review" && (
              <p>Payment requires review. Contact support; do not pay again.</p>
            )}
          </article>
        ))}
      </div>
      {rows.data && !rows.data.items.length && <p>No inspections yet.</p>}
      {rows.data && (
        <Pager
          page={page}
          total={rows.data.total}
          pageSize={20}
          onPage={setPage}
        />
      )}
      <button className={secondary} onClick={rows.reload}>
        Refresh status
      </button>
      <p className="text-sm text-ink-muted">
        Payment is confirmed by the server after verification. Returning from
        checkout alone does not confirm a booking.
      </p>
    </Workspace>
  );
}
export function Saved() {
  const [page, setPage] = useState(1),
    rows = useResource<Page<Listing>>(
      `me/favorites?PageNumber=${page}&PageSize=20`,
    ),
    action = useAction();
  return (
    <Workspace title="Saved homes">
      <Feedback error={rows.error || action.error} />
      {rows.loading && <p>Loading…</p>}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.data?.items.map((p) => (
          <div key={p.id} className="space-y-3">
            <ListingCard property={p} />
            <button
              className={secondary}
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await apiRequest(`/api/v1/me/favorites/${p.id}`, {
                    method: "DELETE",
                  });
                  rows.reload();
                })
              }
            >
              Remove saved home
            </button>
          </div>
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
export function Settings() {
  const p = useResource<Profile>("me"),
    u = useResource<User>("auth/me"),
    action = useAction(),
    { refreshUser } = useAuth();
  return (
    <Workspace title="Profile settings">
      <Feedback
        error={p.error || u.error || action.error}
        notice={action.notice}
      />
      {p.data && (
        <form
          key={JSON.stringify(p.data)}
          className={`${panel} max-w-xl space-y-4`}
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void action.run(async () => {
              await patch("me", {
                displayName: d.get("name"),
                contactEmail: d.get("email") || null,
                contactPhone: d.get("phone") || null,
                shareEmail: d.has("shareEmail"),
                sharePhone: d.has("sharePhone"),
              });
              await refreshUser();
              action.setNotice("Profile saved.");
            });
          }}
        >
          <Field label="Display name">
            <input
              className={input}
              name="name"
              required
              maxLength={100}
              defaultValue={p.data.displayName}
            />
          </Field>
          <Field label="Contact email">
            <input
              className={input}
              name="email"
              type="email"
              defaultValue={p.data.contactEmail ?? ""}
            />
          </Field>
          <Field label="Contact phone">
            <input
              className={input}
              name="phone"
              type="tel"
              pattern="\+[1-9][0-9]{7,14}"
              defaultValue={p.data.contactPhone ?? ""}
            />
          </Field>
          <label className="block">
            <input
              type="checkbox"
              name="shareEmail"
              defaultChecked={p.data.shareEmail}
            />{" "}
            Share contact email on listings
          </label>
          <label className="block">
            <input
              type="checkbox"
              name="sharePhone"
              defaultChecked={p.data.sharePhone}
            />{" "}
            Share contact phone on listings
          </label>
          <button className={button} disabled={action.busy}>
            Save profile
          </button>
        </form>
      )}
      {u.data && (
        <div className={`${panel} max-w-xl space-y-3`}>
          <h2 className="text-xl font-semibold">Account verification</h2>
          <p>
            {u.data.email} ·{" "}
            {u.data.emailVerified ? "Verified" : "Not verified"}
          </p>
          {!u.data.emailVerified && (
            <>
              <button
                className={secondary}
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    await post("auth/verification/start", { channel: "email" });
                    action.setNotice(
                      "Verification requested. Email delivery must be enabled to receive the token.",
                    );
                  })
                }
              >
                Send verification email
              </button>
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  void action.run(async () => {
                    await post("auth/verification/confirm", {
                      channel: "email",
                      token: d.get("token"),
                    });
                    u.reload();
                    action.setNotice("Email verified.");
                  });
                }}
              >
                <Field label="Verification token">
                  <input className={input} name="token" required />
                </Field>
                <button className={button} disabled={action.busy}>
                  Verify email
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </Workspace>
  );
}
export function Notifications() {
  const [page, setPage] = useState(1),
    rows = useResource<Page<Notification>>(
      `me/notifications?PageNumber=${page}&PageSize=20`,
    ),
    action = useAction();
  return (
    <Workspace title="Notifications">
      <Feedback error={rows.error || action.error} />
      {rows.data?.items.map((n) => (
        <article
          key={n.id}
          className={`${panel} mb-3 flex flex-wrap justify-between gap-3`}
        >
          <div>
            <h2 className="capitalize font-semibold">
              {n.kind.replaceAll("_", " ")}
            </h2>
            <p className="text-sm">{new Date(n.createdAt).toLocaleString()}</p>
          </div>
          {!n.readAt && (
            <button
              className={secondary}
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await post(`me/notifications/${n.id}/read`);
                  rows.reload();
                })
              }
            >
              Mark read
            </button>
          )}
        </article>
      ))}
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
export function Messages() {
  const [page, setPage] = useState(1),
    [selected, setSelected] = useState(""),
    [messagePage, setMessagePage] = useState(1),
    [body, setBody] = useState("");
  const rows = useResource<Page<Conversation>>(
      `conversations?PageNumber=${page}&PageSize=20`,
    ),
    messages = useResource<Page<Message>>(
      selected
        ? `conversations/${selected}/messages?PageNumber=${messagePage}&PageSize=50`
        : null,
    ),
    action = useAction(),
    { user } = useAuth();
  return (
    <Workspace title="Messages">
      <Feedback error={rows.error || messages.error || action.error} />
      <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
        <aside className="space-y-2">
          {rows.data?.items.map((c, i) => (
            <button
              key={c.id}
              className={`${selected === c.id ? button : secondary} w-full`}
              onClick={() => {
                setSelected(c.id);
                setMessagePage(1);
                void action.run(async () => {
                  await post(`conversations/${c.id}/read`);
                });
              }}
            >
              Conversation {(page - 1) * 20 + i + 1}
            </button>
          ))}
          {rows.data && (
            <Pager
              page={page}
              total={rows.data.total}
              pageSize={20}
              onPage={setPage}
            />
          )}
        </aside>
        <section className={`${panel} space-y-4`}>
          {selected ? (
            <>
              <button className={secondary} onClick={messages.reload}>
                Refresh messages
              </button>
              {messages.data?.items.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 ${m.senderId === user?.id ? "bg-stone" : "border border-line"}`}
                >
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  <time className="text-xs text-ink-muted">
                    {new Date(m.createdAt).toLocaleString()}
                  </time>
                </div>
              ))}
              {messages.data && (
                <Pager
                  page={messagePage}
                  total={messages.data.total}
                  pageSize={50}
                  onPage={setMessagePage}
                />
              )}
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action.run(async () => {
                    await api.send(selected, body);
                    setBody("");
                    messages.reload();
                  });
                }}
              >
                <Field label="Message">
                  <textarea
                    className={input}
                    required
                    maxLength={4000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </Field>
                <button className={button} disabled={action.busy}>
                  Send
                </button>
              </form>
            </>
          ) : (
            <p>
              Select a conversation, or send an enquiry from a property page.
            </p>
          )}
        </section>
      </div>
    </Workspace>
  );
}
