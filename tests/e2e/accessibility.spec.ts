import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Automated WCAG 2.2 A/AA checks (NFR Accessibility). Automated scans catch a subset of issues;
 * the manual keyboard and screen-reader pass is part of Milestone 8.
 */
const pages = [
  "/",
  "/ofertat",
  "/ofertat?q=asgjeqenukekziston",
  "/harta",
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
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.help}`,
    );
    expect(summary).toEqual([]);
  });
}
