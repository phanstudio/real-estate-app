import { test, expect } from "@playwright/test";
test("public website reads shared live listings without legacy routes", async ({
  page,
}) => {
  test.skip(
    process.env.JAJA_LIVE_SMOKE !== "1",
    "Opt-in read-only check against production",
  );
  const failures: string[] = [];
  const paths: string[] = [];
  page.on("response", (r) => {
    const url = new URL(r.url());
    if (url.pathname.startsWith("/api/")) {
      paths.push(url.pathname);
      if (r.status() >= 400) failures.push(`${url.pathname}: ${r.status()}`);
    }
  });
  page.on("pageerror", (e) => failures.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Find your next home in Nigeria, simply.",
    }),
  ).toBeVisible();
  await page.goto("/properties?listing_type=rent");
  await expect(page.getByText(/Page 1 ·/)).toBeVisible();
  expect(failures).toEqual([]);
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.every((p) => p.startsWith("/api/v1/"))).toBe(true);
  const firstImage = page.locator("main img").first();
  if (await firstImage.count()) {
    await firstImage.scrollIntoViewIfNeeded();
    await expect(firstImage).toHaveJSProperty("complete", true);
    expect(
      await firstImage.evaluate((i: HTMLImageElement) => i.naturalWidth),
    ).toBeGreaterThan(0);
  }
  await page.screenshot({
    path: "test-results/live-listings-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "test-results/live-listings-mobile.png",
    fullPage: true,
  });
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
});
