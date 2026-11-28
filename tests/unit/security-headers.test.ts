import { describe, expect, it } from "vitest";

import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/lib/security/headers";

const headerValue = (isDev: boolean, key: string) =>
  buildSecurityHeaders({ isDev }).find((header) => header.key === key)?.value;

describe("security headers", () => {
  it("forbids framing and plugins in every environment", () => {
    for (const isDev of [true, false]) {
      const csp = buildContentSecurityPolicy({ isDev });
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("base-uri 'self'");
      expect(headerValue(isDev, "X-Frame-Options")).toBe("DENY");
      expect(headerValue(isDev, "X-Content-Type-Options")).toBe("nosniff");
    }
  });

  it("allows unsafe-eval only in development", () => {
    expect(buildContentSecurityPolicy({ isDev: true })).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy({ isDev: false })).not.toContain("'unsafe-eval'");
  });

  it("upgrades insecure requests only in production", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).toContain("upgrade-insecure-requests");
    expect(buildContentSecurityPolicy({ isDev: true })).not.toContain("upgrade-insecure-requests");
  });

  it("limits geolocation to our own origin", () => {
    expect(headerValue(false, "Permissions-Policy")).toContain("geolocation=(self)");
  });
});
