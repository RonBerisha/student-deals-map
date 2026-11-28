import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv, resolveSiteUrl } from "@/lib/env";

describe("parsePublicEnv", () => {
  it("treats empty strings from .env.example as unset", () => {
    const env = parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "", NEXT_PUBLIC_SUPABASE_URL: "" });
    expect(env.NEXT_PUBLIC_SITE_URL).toBeUndefined();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
  });

  it("accepts valid URLs", () => {
    const env = parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co" });
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://abc.supabase.co");
  });

  it("rejects non-http URLs", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("requires tile URL templates to use https", () => {
    const tiles = "https://api.maptiler.com/maps/dataviz-light/{z}/{x}/{y}.png";
    expect(parsePublicEnv({ NEXT_PUBLIC_MAP_TILE_URL: tiles }).NEXT_PUBLIC_MAP_TILE_URL).toBe(
      tiles,
    );
    expect(() =>
      parsePublicEnv({ NEXT_PUBLIC_MAP_TILE_URL: "http://tiles/{z}/{x}/{y}" }),
    ).toThrow();
  });
});

describe("parseServerEnv", () => {
  it("rejects a short IP hash secret without echoing its value", () => {
    const secret = "too-short-secret";
    try {
      parseServerEnv({ IP_HASH_SECRET: secret });
      expect.unreachable("expected parseServerEnv to throw");
    } catch (error) {
      expect(String(error)).toMatch(/IP_HASH_SECRET/);
      expect(String(error)).not.toContain(secret);
    }
  });

  it("accepts a 32+ character secret", () => {
    const env = parseServerEnv({ IP_HASH_SECRET: "x".repeat(32) });
    expect(env.IP_HASH_SECRET).toHaveLength(32);
  });
});

describe("resolveSiteUrl", () => {
  it("prefers the explicit site URL", () => {
    expect(
      resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://example.com", VERCEL_URL: "x.vercel.app" })
        .href,
    ).toBe("https://example.com/");
  });

  it("uses the production domain in Vercel production", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "deals.example.com",
        VERCEL_URL: "deploy-123.vercel.app",
      }).href,
    ).toBe("https://deals.example.com/");
  });

  it("uses the deployment URL in previews", () => {
    expect(
      resolveSiteUrl({ VERCEL_ENV: "preview", VERCEL_URL: "deploy-123.vercel.app" }).href,
    ).toBe("https://deploy-123.vercel.app/");
  });

  it("falls back to localhost", () => {
    expect(resolveSiteUrl({}).href).toBe("http://localhost:3000/");
  });
});
