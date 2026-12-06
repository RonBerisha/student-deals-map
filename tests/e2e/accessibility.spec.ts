import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

import { sq } from "../../lib/i18n/sq";

type Options = {
  /**
   * Owner decision 2026-12-06 (ADR-027): ignore `target-size` on map markers only. With the mobile
   * preview sheet open, markers it partly covers fall under 24 px; WCAG 2.5.8's "equivalent"
   * exception applies (the list's 44 px "Shfaq në hartë" buttons, and closing the sheet). Every
   * other rule and element is still checked.
   */
  readonly allowCoveredMarkers?: boolean;
};

async function violations(page: Page, { allowCoveredMarkers = false }: Options = {}) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations
    .map((v) =>
      allowCoveredMarkers && v.id === "target-size"
        ? { ...v, nodes: v.nodes.filter((node) => !node.html.includes("leaflet-marker-icon")) }
        : v,
    )
    .filter((v) => v.nodes.length > 0)
    .map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes.length} × ${v.help} — ` +
        v.nodes.map((node) => node.target.join(" ")).join(", "),
    );
}

/**
 * Automated WCAG 2.2 A/AA checks (NFR Accessibility). Automated scans catch a subset of issues;
 * the manual keyboard and screen-reader pass is part of Milestone 8.
 */
const pages = [
  "/",
  "/ofertat",
  "/ofertat?q=asgjeqenukekziston",
  "/harta",
  "/ofertat?afer=1",
  "/harta?afer=1",
  "/kategorite/kafene",
  "/bizneset/kafe-fakulteti",
  "/shto-oferte",
  "/rreth-nesh",
  "/privatesia",
  "/kushtet",
  "/bizneset/nuk-ekziston",
];

for (const path of pages) {
  test(`no WCAG A/AA violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await violations(page)).toEqual([]);
  });
}

test("no WCAG A/AA violations with the map preview open (clusters, nearby)", async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(["geolocation"], baseURL ? { origin: baseURL } : undefined);
  await context.setGeolocation({ latitude: 42.6486, longitude: 21.1668 });
  await page.goto("/harta?afer=1");
  await expect(page.getByText(sq.nearby.sortedFromYou)).toBeVisible();
  const marker = page.locator(".leaflet-marker-icon[aria-label]").first();
  const fallback = page.getByText(sq.map.unavailable);
  await expect(marker.or(fallback)).toBeVisible();
  test.skip(await fallback.isVisible(), "no tile provider configured for this run");
  await marker.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: /^Parapamja: / })).toBeVisible();
  expect(await violations(page, { allowCoveredMarkers: true })).toEqual([]);
});
