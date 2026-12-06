import type { BrowserContext, Page } from "@playwright/test";

import { expect, test } from "./fixtures";

import { sq } from "../../lib/i18n/sq";

/** Near Fakulteti Ekonomik, south of the centre (demo data). */
const STUDENT = { latitude: 42.6486, longitude: 21.1668 };

async function allowLocation(context: BrowserContext, baseURL: string | undefined) {
  await context.grantPermissions(["geolocation"], baseURL ? { origin: baseURL } : undefined);
  await context.setGeolocation(STUDENT);
}

/** Replaces the Geolocation API before any page script runs and counts calls. */
async function stubGeolocation(page: Page, outcome: "deny" | "hang") {
  await page.addInitScript((mode) => {
    const calls = { count: 0 };
    Object.defineProperty(window, "__geoCalls", { value: calls });
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: PositionCallback, fail: PositionErrorCallback) => {
          calls.count += 1;
          if (mode === "deny") {
            fail({
              code: 1,
              message: "denied",
              PERMISSION_DENIED: 1,
              POSITION_UNAVAILABLE: 2,
              TIMEOUT: 3,
            });
          }
        },
      },
    });
  }, outcome);
}

/** "350 m larg" / "1,2 km nga qendra" → metres. */
function metres(label: string): number {
  const match = /^([\d\s ]+(?:,\d)?)\s*(m|km)/.exec(label);
  if (!match?.[1]) throw new Error(`not a distance: ${label}`);
  const value = Number(match[1].replace(/[\s ]/g, "").replace(",", "."));
  return match[2] === "km" ? value * 1000 : value;
}

async function distanceLabels(page: Page, suffix: RegExp): Promise<number[]> {
  const labels = await page.getByRole("article").getByText(suffix).allTextContents();
  return labels.map(metres);
}

function expectAscending(values: number[]) {
  expect(values.length).toBeGreaterThan(1);
  expect([...values].sort((a, b) => a - b)).toEqual(values);
}

test.describe("discovery flow (M5)", () => {
  test("search → category → nearby → map preview → business page", async ({
    page,
    context,
    baseURL,
  }) => {
    test.slow(); // five pages in one journey
    await allowLocation(context, baseURL);
    await page.goto("/ofertat");

    // Search as you type (FR-3): the URL follows after a pause, typos are tolerated.
    await page.getByLabel(sq.search.label).fill("kafne");
    await expect(page).toHaveURL(/[?&]q=kafne/);
    await expect(page.getByRole("link", { name: "Kafe Fakulteti" }).first()).toBeVisible();

    // Category (FR-4) keeps the query.
    await page
      .getByRole("navigation", { name: sq.categories.filterLabel })
      .getByRole("link", { name: "Kafene" })
      .click();
    await expect(page).toHaveURL(/q=kafne&kategoria=kafene/);

    // Nearby (FR-5) keeps both and sorts by distance from the visitor.
    await page.getByRole("link", { name: sq.nearby.toggle }).click();
    await expect(page).toHaveURL(/q=kafne&kategoria=kafene&afer=1/);
    await expect(page.getByText(sq.nearby.sortedFromYou)).toBeVisible();
    expectAscending(await distanceLabels(page, / larg$/));
    // The position never reaches the URL.
    expect(page.url()).not.toMatch(/42\.6|21\.1|lat|lng/);

    // Map in nearby mode: permission is already granted, so no button is needed.
    await page.goto("/harta?afer=1");
    await expect(page.getByText(sq.nearby.sortedFromYou)).toBeVisible();
    const marker = page.locator(".leaflet-marker-icon[aria-label]").first();
    const fallback = page.getByText(sq.map.unavailable);
    await expect(marker.or(fallback)).toBeVisible();
    test.skip(await fallback.isVisible(), "no tile provider configured for this run");

    const name = ((await marker.getAttribute("aria-label")) ?? "").split(",")[0] ?? "";
    await marker.focus();
    await page.keyboard.press("Enter");
    const preview = page.getByRole("region", { name: sq.map.previewLabel(name) });
    await expect(preview).toBeVisible();
    await expect(preview.getByText(/ larg$/)).toBeVisible();

    const viewport = page.viewportSize();
    if (viewport && viewport.width < 1024) {
      // Mobile: a bottom sheet pinned to the viewport's bottom edge.
      const box = await preview.boundingBox();
      expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(viewport.height);
    }

    // Keyboard activation: in local dev runs the Next.js dev badge covers the sheet's corner.
    await preview.getByRole("link", { name: sq.map.viewBusiness }).press("Enter");
    await expect(page).toHaveURL(/\/bizneset\//);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("denied location falls back to the Prishtinë centre", async ({ page }) => {
    await stubGeolocation(page, "deny");
    await page.goto("/ofertat");
    await page.getByRole("link", { name: sq.nearby.toggle }).click();
    await expect(page).toHaveURL(/afer=1/);
    await expect(page.getByText(sq.nearby.denied)).toBeVisible();
    expectAscending(await distanceLabels(page, / nga qendra$/));
  });

  test("a shared nearby link asks only after a click", async ({ page }) => {
    await stubGeolocation(page, "hang");
    await page.goto("/ofertat?afer=1");
    const status = page.getByRole("status").filter({ hasText: sq.nearby.prompt });
    await expect(status).toBeVisible();
    await expect(status.getByText(sq.nearby.privacy)).toBeVisible();
    const calls = () =>
      page.evaluate(
        () => (window as unknown as { __geoCalls: { count: number } }).__geoCalls.count,
      );
    expect(await calls()).toBe(0);
    await status.getByRole("button", { name: sq.nearby.useLocation }).click();
    await expect(page.getByText(sq.nearby.locating)).toBeVisible();
    expect(await calls()).toBe(1);
  });

  test("showing a business from the list opens its cluster on the map", async ({ page }) => {
    await page.goto("/harta");
    const fallback = page.getByText(sq.map.unavailable);
    await expect(page.locator(".leaflet-container").or(fallback)).toBeVisible();
    test.skip(await fallback.isVisible(), "no tile provider configured for this run");

    const listToggle = page.getByRole("button", { name: sq.map.showList });
    if (await listToggle.isVisible()) await listToggle.click();
    const item = page
      .getByRole("region", { name: sq.map.listLabel })
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: "Kafe Fakulteti" }) });
    await item.getByRole("button", { name: sq.map.showOnMap }).click();

    await expect(
      page.getByRole("region", { name: sq.map.previewLabel("Kafe Fakulteti") }),
    ).toBeVisible();
    await expect(page.locator('.leaflet-marker-icon[aria-label^="Kafe Fakulteti"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("region", { name: sq.map.previewLabel("Kafe Fakulteti") }),
    ).toBeHidden();
  });
});
