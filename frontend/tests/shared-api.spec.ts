import { test, expect, type Page } from "@playwright/test";
const propertyId = "11111111-1111-4111-8111-111111111111",
  userId = "22222222-2222-4222-8222-222222222222",
  bookingId = "33333333-3333-4333-8333-333333333333";
const listing = {
  id: propertyId,
  title: "A shared Lagos home",
  description:
    "A comfortable apartment available in the mobile app and website.",
  propertyType: "Apartment",
  listingType: "rent",
  price: 800000,
  currency: "NGN",
  rentPeriod: "yearly",
  bedrooms: 2,
  bathrooms: 2,
  areaSquareMetres: 90,
  status: "published",
  publishedAt: "2026-01-01T00:00:00Z",
  location: {
    country: "NG",
    region: "Lagos",
    city: "Ikeja",
    neighborhood: "GRA",
    streetAddress: null,
    mapPoint: { latitude: 6.6, longitude: 3.35 },
    approximate: true,
  },
  images: [],
  amenityIds: [],
  version: "version1",
  inspection: { fee: 5000, currency: "NGN", rules: "Please arrive on time." },
  inspectionAvailable: true,
};
const session = {
  accessToken: "shared-access",
  refreshToken: "shared-refresh",
  expiresAt: "2099-01-01T00:00:00Z",
};
const user = {
  id: userId,
  email: "test@example.com",
  phone: null,
  emailVerified: true,
  phoneVerified: false,
  suspended: false,
  roles: ["Tenant", "Buyer"],
};
const profile = {
  id: userId,
  displayName: "Test Buyer",
  contactEmail: null,
  contactPhone: null,
  shareEmail: false,
  sharePhone: false,
};
const booking = {
  id: bookingId,
  propertyId,
  scheduledAt: "2098-01-01T12:00:00Z",
  expiresAt: "2097-12-31T12:00:00Z",
  status: "pending_advertiser",
  amountMinor: 500000,
  currency: "NGN",
  rules: "Please arrive on time.",
};
function paged(items: unknown[], pageNumber = 1, total = items.length) {
  return { items, total, pageNumber, pageSize: 20 };
}
async function setup(
  page: Page,
  roles = ["Tenant", "Buyer"],
  signedIn = false,
) {
  const calls: {
    path: string;
    method: string;
    body: any;
    headers: Record<string, string>;
  }[] = [];
  if (signedIn)
    await page.addInitScript(
      (s) => localStorage.setItem("jajarent.dotnet.session", JSON.stringify(s)),
      session,
    );
  await page.route(/^https?:\/\/[^/]+\/api\//, async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname;
    const call = {
      path,
      method: request.method(),
      body: request.postData() ? JSON.parse(request.postData()!) : null,
      headers: request.headers(),
    };
    calls.push(call);
    let body: unknown = {},
      status = 200;
    if (!path.startsWith("/api/v1/")) {
      status = 404;
      body = { title: "Legacy route used" };
    } else if (path.endsWith("/auth/login") || path.endsWith("/auth/refresh"))
      body = session;
    else if (path.endsWith("/auth/register") || path.endsWith("/auth/me"))
      body = { ...user, roles };
    else if (path.endsWith("/auth/logout")) status = 204;
    else if (path === "/api/v1/me") body = profile;
    else if (path.endsWith("/property-types")) body = ["Apartment", "House"];
    else if (path.endsWith("/amenities")) body = [];
    else if (path.endsWith("/app/config"))
      body = {
        apiVersion: "v1",
        accountRoles: roles,
        currencies: ["NGN"],
        features: { paidPromotions: true, messaging: true, favorites: true },
        kycRequiredRoles: [],
      };
    else if (path === "/api/v1/properties")
      body = paged(
        [listing],
        Number(url.searchParams.get("PageNumber") ?? 1),
        21,
      );
    else if (path === `/api/v1/properties/${propertyId}`) body = listing;
    else if (path.endsWith("/me/notifications")) body = paged([]);
    else if (path === `/api/v1/properties/${propertyId}/inspections`)
      body = booking;
    else if (
      path.endsWith("/me/inspections") ||
      path.endsWith("/advertiser/inspections")
    )
      body = paged([booking]);
    else if (path.endsWith("/accept"))
      body = { ...booking, status: "awaiting_payment" };
    else if (path.endsWith("/checkout"))
      body = {
        reference: "insp-reference",
        url: "https://checkout.paystack.com/test-session",
      };
    else if (path === `/api/v1/advertiser/properties/${propertyId}`)
      body = { ...listing, status: "draft", ownerId: userId };
    else if (path.endsWith("/images")) body = [];
    else if (path.endsWith("/documents")) body = paged([]);
    else if (path.endsWith("/upload-url"))
      body = {
        uploadId: "upload1",
        url: "https://1ac23b5238a7e0a64e0e43e1d195c56a.r2.cloudflarestorage.com/jaja-bucket-dev/test?signature=example",
        contentType: "image/png",
        expiresAt: "2099-01-01T00:00:00Z",
      };
    else if (path.endsWith("/complete")) body = "image1";
    else if (path.endsWith("/admin/properties"))
      body = paged([{ ...listing, status: "pending_review" }]);
    else if (path.endsWith("/approve") || path.endsWith("/reject"))
      status = 204;
    else {
      status = 404;
      body = { title: `Unexpected route: ${path}` };
    }
    await route.fulfill({
      status,
      contentType: "application/json",
      body: status === 204 ? undefined : JSON.stringify(body),
    });
  });
  return calls;
}
test("login uses shared identity contract and namespaces old tokens", async ({
  page,
}) => {
  const calls = await setup(page);
  await page.addInitScript(() =>
    localStorage.setItem("jajarent.token", "legacy-python-token"),
  );
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("Password", { exact: true }).fill("StrongPassword!123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Test Buyer" }),
  ).toBeVisible();
  expect(calls.find((c) => c.path.endsWith("/auth/login"))?.body).toEqual({
    identifier: "test@example.com",
    password: "StrongPassword!123",
  });
  expect(
    calls.some((c) => c.headers.authorization === "Bearer legacy-python-token"),
  ).toBe(false);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(calls.find((c) => c.path.endsWith("/auth/logout"))?.body).toEqual({
    refreshToken: "shared-refresh",
  });
});
test("registration creates shared buyer and tenant roles then logs in", async ({
  page,
}) => {
  const calls = await setup(page);
  await page.goto("/register");
  await page.getByLabel("Name", { exact: true }).fill("New Person");
  await page.getByLabel("Email", { exact: true }).fill("new@example.com");
  await page.getByLabel("Password", { exact: true }).fill("StrongPassword!123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account/);
  expect(
    calls.find((c) => c.path.endsWith("/auth/register"))?.body,
  ).toMatchObject({
    displayName: "New Person",
    roles: ["Tenant", "Buyer"],
    phone: null,
  });
});
test("listing search maps price, listing type and pagination to the shared API", async ({
  page,
}) => {
  const calls = await setup(page);
  await page.goto("/properties?listing_type=buy&min_price=100&sort=price_asc");
  await expect(
    page.getByRole("heading", { name: "A shared Lagos home" }),
  ).toBeVisible();
  const request = page.waitForRequest(
    (r) => new URL(r.url()).searchParams.get("PageNumber") === "2",
  );
  await page.getByRole("button", { name: "Next", exact: true }).click();
  const url = new URL((await request).url());
  expect(url.searchParams.get("ListingType")).toBe("sale");
  expect(url.searchParams.get("Currency")).toBe("NGN");
  expect(url.searchParams.get("MinPrice")).toBe("100");
  expect(calls.every((c) => c.path.startsWith("/api/v1/"))).toBe(true);
});
test("inspection request uses a UTC timestamp and idempotency key", async ({
  page,
}) => {
  const calls = await setup(page, undefined, true);
  await page.goto(`/properties/${propertyId}`);
  await page
    .getByLabel("Date and time (your local timezone)")
    .fill("2098-01-01T12:00");
  await page.getByRole("button", { name: "Request inspection" }).click();
  await expect(page).toHaveURL(/\/bookings/);
  const call = calls.find(
    (c) =>
      c.method === "POST" &&
      c.path.endsWith(`/properties/${propertyId}/inspections`),
  );
  expect(call?.body.scheduledAt).toMatch(/Z$/);
  expect(call?.headers["idempotency-key"]).toMatch(/^[a-f0-9-]{36}$/);
  await expect(
    page.getByText("pending advertiser", { exact: true }),
  ).toBeVisible();
});
test("retries preserve the inspection idempotency key", async ({ page }) => {
  await setup(page, undefined, true);
  const keys: string[] = [];
  await page.route(
    `**/api/v1/properties/${propertyId}/inspections`,
    async (route) => {
      keys.push(route.request().headers()["idempotency-key"]);
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Please retry" }),
      });
    },
  );
  await page.goto(`/properties/${propertyId}`);
  await page
    .getByLabel("Date and time (your local timezone)")
    .fill("2098-01-01T12:00");
  await page.getByRole("button", { name: "Request inspection" }).click();
  await expect(page.getByRole("alert")).toContainText("Please retry");
  await page.getByRole("button", { name: "Request inspection" }).click();
  await expect.poll(() => keys.length).toBe(2);
  expect(keys[0]).toBe(keys[1]);
});
test("advertiser accepts a shared inspection request", async ({ page }) => {
  const calls = await setup(page, ["Agent"], true);
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await expect
    .poll(() =>
      calls.some(
        (c) => c.path === `/api/v1/advertiser/inspections/${bookingId}/accept`,
      ),
    )
    .toBe(true);
});
test("signed photo upload sends no API token to storage and completes the intent", async ({
  page,
}) => {
  const calls = await setup(page, ["Landlord"], true);
  let uploadHeaders: Record<string, string> = {};
  await page.route(
    /\/(?:_storage\/)?jaja-bucket-dev\/test\?signature=example$/,
    async (route) => {
      uploadHeaders = route.request().headers();
      await route.fulfill({ status: 200 });
    },
  );
  await page.goto(`/studio/properties/${propertyId}/edit`);
  await page.getByLabel("File", { exact: true }).setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from("test image"),
  });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Upload complete");
  expect(uploadHeaders.authorization).toBeUndefined();
  expect(calls.find((c) => c.path.endsWith("/complete"))?.body.uploadId).toBe(
    "upload1",
  );
});
test("admin approval uses the existing audited API flow", async ({ page }) => {
  const calls = await setup(page, ["Admin"], true);
  page.on("dialog", (d) => d.accept("Reviewed for publication"));
  await page.goto("/admin");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect
    .poll(() =>
      calls.some(
        (c) =>
          c.path.endsWith(`/${propertyId}/approve`) &&
          c.body.reason === "Reviewed for publication",
      ),
    )
    .toBe(true);
});
test("expired sessions refresh once for simultaneous account requests", async ({
  page,
}) => {
  const calls = await setup(page, undefined, false);
  await page.addInitScript(
    (s) => localStorage.setItem("jajarent.dotnet.session", JSON.stringify(s)),
    { ...session, expiresAt: "2000-01-01T00:00:00Z" },
  );
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Hello, Test Buyer" }),
  ).toBeVisible();
  expect(calls.filter((c) => c.path.endsWith("/auth/refresh"))).toHaveLength(1);
});
test("validation errors are visible and never treated as successful bookings", async ({
  page,
}) => {
  await setup(page, undefined, true);
  await page.route(`**/api/v1/properties/${propertyId}/inspections`, (r) =>
    r.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({
        detail: "This inspection time is no longer available.",
      }),
    }),
  );
  await page.goto(`/properties/${propertyId}`);
  await page
    .getByLabel("Date and time (your local timezone)")
    .fill("2098-01-01T12:00");
  await page.getByRole("button", { name: "Request inspection" }).click();
  await expect(page.getByRole("alert")).toContainText("no longer available");
  await expect(page).toHaveURL(new RegExp(`/properties/${propertyId}`));
});

test("checkout redirects to Paystack and does not confirm a booking client-side", async ({
  page,
}) => {
  const calls = await setup(page, undefined, true);
  await page.route("**/api/v1/me/inspections?*", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(paged([{ ...booking, status: "awaiting_payment" }])),
    }),
  );
  await page.route("https://checkout.paystack.com/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<h1>Payment provider</h1>",
    }),
  );
  await page.goto("/bookings");
  await page.getByRole("button", { name: "Pay inspection fee" }).click();
  await expect(page).toHaveURL("https://checkout.paystack.com/test-session");
  expect(
    calls.some((c) => /confirm|paid/.test(c.path) && c.method === "POST"),
  ).toBe(false);
});

test("disabled payments do not offer checkout", async ({ page }) => {
  await setup(page, undefined, true);
  await page.route("**/api/v1/me/inspections?*", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(paged([{ ...booking, status: "awaiting_payment" }])),
    }),
  );
  await page.route("**/api/v1/app/config", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ features: { paidPromotions: false } }),
    }),
  );
  await page.goto("/bookings");
  await expect(page.getByText(/Payments are not enabled yet/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pay inspection fee" }),
  ).toHaveCount(0);
});

test("non-advertisers cannot open the property editor", async ({ page }) => {
  const calls = await setup(page, undefined, true);
  await page.goto(`/studio/properties/${propertyId}/edit`);
  await expect(page).toHaveURL(/\/account/);
  expect(calls.some((c) => c.path.includes("/advertiser/"))).toBe(false);
});

test("failed storage uploads never complete the upload intent", async ({
  page,
}) => {
  // The default test build uses direct storage; this checks the contract of the intent failure path.
  const calls = await setup(page, ["Agent"], true);
  await page.route(
    /\/(?:_storage\/)?jaja-bucket-dev\/test\?signature=example$/,
    (r) => r.fulfill({ status: 403, body: "Access denied" }),
  );
  await page.goto(`/studio/properties/${propertyId}/edit`);
  await page.getByLabel("File", { exact: true }).setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from("test"),
  });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Upload failed");
  expect(calls.some((c) => c.path.endsWith("/complete"))).toBe(false);
});
