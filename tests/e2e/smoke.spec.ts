import { expect, test } from "@playwright/test";

import { sq } from "../../lib/i18n/sq";

test.describe("home page smoke test", () => {
  test("renders in Albanian with the expected title, heading and demo notice", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "sq");
    await expect(page).toHaveTitle(sq.meta.title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sq.home.title);
    // Demo data is always labelled as such (ADR-017).
    await expect(page.getByText(sq.demo.banner)).toBeVisible();
  });

  test("sends the baseline security headers", async ({ request }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("geolocation=(self)");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});
