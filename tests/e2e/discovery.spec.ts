import { expect, test, type Page } from "@playwright/test";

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

  test("returns a real 404 for unknown businesses and pages", async ({ page }) => {
    const business = await page.goto("/bizneset/nuk-ekziston");
    expect(business?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.notFound.title);
    const unknown = await page.goto("/faqe-qe-nuk-ekziston");
    expect(unknown?.status()).toBe(404);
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

  test("shows the map or, without a tile provider, a clear notice", async ({ page }) => {
    await page.goto("/harta");
    await expect(
      page.locator(".leaflet-container").or(page.getByText(sq.map.unavailable)),
    ).toBeVisible();
  });
});
