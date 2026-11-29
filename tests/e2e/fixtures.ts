import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

/** 1×1 transparent PNG. */
const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

/**
 * CI builds with a placeholder tile server (`tiles.e2e.invalid`, see ci.yml) so the map renders
 * without a real provider. Answer those requests instantly: unresolvable hosts can otherwise stall
 * `networkidle` and make tests flaky.
 */
export const test = base.extend<{ placeholderTiles: void }>({
  placeholderTiles: [
    async ({ page }, use) => {
      await page.route("https://tiles.e2e.invalid/**", (route) =>
        route.fulfill({ status: 200, contentType: "image/png", body: TRANSPARENT_PNG }),
      );
      await use();
    },
    { auto: true },
  ],
});
