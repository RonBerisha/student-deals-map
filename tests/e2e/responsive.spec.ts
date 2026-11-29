import { expect, test } from "@playwright/test";

/**
 * NFR Responsiveness: every public page at the widths from PROJECT_PLAN §4 (390 px is covered by
 * the mobile projects). Fails on horizontal scrolling or any element sticking out of the viewport.
 */
const widths = [360, 768, 1024, 1440] as const;
const pages = [
  "/",
  "/ofertat",
  "/ofertat?q=asgjeqenukekziston",
  "/harta",
  "/kategorite/ushqim",
  "/bizneset/kafe-fakulteti",
  "/shto-oferte",
  "/privatesia",
  "/bizneset/nuk-ekziston",
];

test.describe("responsive layout", () => {
  for (const width of widths) {
    for (const path of pages) {
      test(`${width}px ${path}`, async ({ page }) => {
        // Viewports are set per test; one browser is enough for layout geometry.
        test.skip(test.info().project.name !== "desktop-chromium", "desktop-chromium only");
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await page.waitForLoadState("networkidle");

        const result = await page.evaluate(() => {
          const viewport = document.documentElement.clientWidth;
          const offenders = [...document.querySelectorAll("body *")]
            .filter((el) => {
              const style = getComputedStyle(el);
              if (style.position === "fixed" || style.visibility === "hidden") return false;
              // Elements inside a horizontal scroller (category chips) may extend beyond it.
              if (el.closest("ul.overflow-x-auto")) return false;
              // Leaflet positions tiles outside the visible map on purpose.
              if (el.closest(".leaflet-container")) return false;
              const rect = el.getBoundingClientRect();
              return rect.width > 0 && (rect.right > viewport + 1 || rect.left < -1);
            })
            .slice(0, 5)
            .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
          return {
            overflow: document.documentElement.scrollWidth - viewport,
            offenders,
          };
        });

        expect(result.offenders).toEqual([]);
        expect(result.overflow).toBeLessThanOrEqual(0);
      });
    }
  }
});
