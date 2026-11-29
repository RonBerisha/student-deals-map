import { describe, expect, it } from "vitest";

import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/lib/security/headers";

function headerMap(isDev: boolean): Map<string, string> {
  return new Map(buildSecurityHeaders({ isDev }).map(({ key, value }) => [key, value]));
}

describe("buildContentSecurityPolicy", () => {
  it("locks down framing, plugins, base URI and form targets", () => {
    const csp = buildContentSecurityPolicy({ isDev: false });
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it("never allows unsafe-eval in production", () => {
    const csp = buildContentSecurityPolicy({ isDev: false });
    expect(csp).not.toContain("unsafe-eval");
  });

  it("allows unsafe-eval only in development", () => {
    const csp = buildContentSecurityPolicy({ isDev: true });
    expect(csp).toContain("'unsafe-eval'");
  });

  it("does not rewrite requests to https (breaks WebKit on localhost; HSTS covers production)", () => {
    expect(buildContentSecurityPolicy({ isDev: false })).not.toContain("upgrade-insecure-requests");
  });
});

describe("buildSecurityHeaders", () => {
  it("includes the baseline headers", () => {
    const headers = headerMap(false);
    expect(headers.get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(headers.has("Content-Security-Policy")).toBe(true);
  });

  it("allows geolocation for this origin only and denies camera/microphone/payment", () => {
    const policy = headerMap(false).get("Permissions-Policy") ?? "";
    expect(policy).toContain("geolocation=(self)");
    expect(policy).toContain("camera=()");
    expect(policy).toContain("microphone=()");
    expect(policy).toContain("payment=()");
  });

  it("has no duplicate header keys", () => {
    const keys = buildSecurityHeaders({ isDev: false }).map(({ key }) => key.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
});
