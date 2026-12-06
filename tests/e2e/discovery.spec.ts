import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

import { sq } from "../../lib/i18n/sq";

/** Mobile projects use the menu disclosure; desktop shows the links inline. */
async function openNavLink(page: Page, name: string) {
  const menu = page.getByLabel(sq.nav.menu);
  if (await menu.isVisible()) await menu.click();
  await page
    .getByRole("navigation", { name: sq.nav.label })
    .getByRole("link", { name })
    .filter({ visible: true })
    .click();
}

test.describe("discovery", () => {
  test("navigates from the home page to the offer list", async ({ page }) => {
    await page.goto("/");
    await openNavLink(page, sq.nav.deals);
    await expect(page).toHaveURL(/\/ofertat$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.deals.title);
    await expect(page.getByRole("article").first()).toBeVisible();
  });

  test("searches without diacritics (S-03)", async ({ page }) => {
    await page.goto("/ofertat");
    await page.getByLabel(sq.search.label).fill("cajtore");
    await page.getByRole("button", { name: sq.search.submit }).click();
    await expect(page).toHaveURL(/q=cajtore/);
    await expect(page.getByText(sq.deals.count(1))).toBeVisible();
    await expect(page.getByRole("link", { name: "Çajtore Lëkura" })).toBeVisible();
  });

  test("filters by category through the URL (FR-4)", async ({ page }) => {
    await page.goto("/ofertat");
    await page
      .getByRole("navigation", { name: sq.categories.filterLabel })
      .getByRole("link", { name: "Ushqim" })
      .click();
    await expect(page).toHaveURL(/kategoria=ushqim/);
    const chip = page
      .getByRole("navigation", { name: sq.categories.filterLabel })
      .getByRole("link", { name: "Ushqim" });
    await expect(chip).toHaveAttribute("aria-current", "page");
    for (const article of await page.getByRole("article").all()) {
      await expect(article.getByText("Ushqim", { exact: true })).toBeVisible();
    }
  });

  test("shows an empty state with a way back", async ({ page }) => {
    await page.goto("/ofertat?q=asgjeqenukekziston");
    await expect(page.getByText(sq.deals.emptyTitle)).toBeVisible();
    await page.getByRole("link", { name: sq.deals.clearFilters }).click();
    await expect(page).toHaveURL(/\/ofertat$/);
    await expect(page.getByRole("article").first()).toBeVisible();
  });

  test("shows a business page with offers, contact and directions (FR-6, FR-10)", async ({
    page,
  }) => {
    await page.goto("/bizneset/kafe-fakulteti");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kafe Fakulteti");
    await expect(page.getByRole("article")).toHaveCount(2);
    const directions = page.getByRole("link", { name: new RegExp(sq.business.directions) });
    await expect(directions).toHaveAttribute(
      "href",
      /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/,
    );
    await expect(directions).toHaveAttribute("rel", "noopener noreferrer");
    await expect(page.getByRole("heading", { name: sq.business.hours })).toBeVisible();
  });

  test("unknown slugs show the not-found page and stay out of search results", async ({ page }) => {
    // A fresh slug exercises the first request, which Cache Components answers with 200 + noindex
    // (soft 404; ADR-020 update). Cached repeats answer 404. Both must show not-found + noindex.
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    for (const path of [`/bizneset/nuk-ekziston-${suffix}`, `/kategorite/nuk-ekziston-${suffix}`]) {
      const response = await page.goto(path);
      expect([200, 404]).toContain(response?.status());
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.notFound.title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  });

  test("returns a real 404 for routes that do not exist", async ({ page }) => {
    const unknown = await page.goto("/faqe-qe-nuk-ekziston");
    expect(unknown?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.notFound.title);
  });

  test("opens and closes the report dialog with the keyboard (FR-11 UI)", async ({ page }) => {
    await page.goto("/bizneset/kafe-fakulteti");
    await page.getByRole("button", { name: sq.deal.report }).first().click();
    const dialog = page.getByRole("dialog", { name: sq.report.title });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: sq.report.submitButton })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});

test.describe("map page", () => {
  test("offers the list as an alternative to the map (FR-1, FR-2)", async ({ page }) => {
    await page.goto("/harta");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.map.title);
    const listToggle = page.getByRole("button", { name: sq.map.showList });
    if (await listToggle.isVisible()) await listToggle.click();
    const list = page.getByRole("region", { name: sq.map.listLabel });
    await expect(list.getByRole("link", { name: "Kafe Fakulteti" })).toBeVisible();
  });

  test("selects a marker with the keyboard (Enter) and closes the preview", async ({ page }) => {
    await page.goto("/harta");
    // Business markers carry an aria-label; cluster bubbles are labelled by their content.
    const marker = page.locator(".leaflet-marker-icon[aria-label]").first();
    const fallback = page.getByText(sq.map.unavailable);
    await expect(marker.or(fallback)).toBeVisible();
    test.skip(await fallback.isVisible(), "no tile provider configured for this run");

    const label = (await marker.getAttribute("aria-label")) ?? "";
    const businessName = label.split(",")[0] ?? "";
    await marker.focus();
    await page.keyboard.press("Enter");
    const close = page.getByRole("button", { name: sq.map.closePreview });
    await expect(close).toBeVisible();
    await expect(
      page.locator('[aria-live="polite"]').getByRole("link", { name: businessName }),
    ).toBeVisible();
    await close.click();
    await expect(close).toBeHidden();
  });

  test("uses 44px zoom controls", async ({ page }) => {
    await page.goto("/harta");
    const zoomIn = page.locator(".leaflet-control-zoom-in");
    const fallback = page.getByText(sq.map.unavailable);
    await expect(zoomIn.or(fallback)).toBeVisible();
    test.skip(await fallback.isVisible(), "no tile provider configured for this run");
    const box = await zoomIn.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test("shows the map or, without a tile provider, a clear notice", async ({ page }) => {
    await page.goto("/harta");
    await expect(
      page.locator(".leaflet-container").or(page.getByText(sq.map.unavailable)),
    ).toBeVisible();
  });
});
