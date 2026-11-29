import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv, resolveSiteUrl } from "@/lib/env";

describe("parsePublicEnv", () => {
  it("accepts an empty environment (all optional in Milestone 2)", () => {
    expect(parsePublicEnv({})).toEqual({});
  });

  it("treats empty strings as unset", () => {
    expect(parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "  " }).NEXT_PUBLIC_SUPABASE_URL).toBe(
      undefined,
    );
  });

  it("accepts valid http(s) URLs", () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://example.com");
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  });

  it("rejects non-http URL schemes", () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "javascript:alert(1)" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("accepts the Supabase project URL with or without a trailing slash", () => {
    for (const value of ["https://abc.supabase.co", "https://abc.supabase.co/"]) {
      expect(parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: value }).NEXT_PUBLIC_SUPABASE_URL).toBe(
        "https://abc.supabase.co",
      );
    }
  });

  it("rejects a Supabase URL with a path, without echoing the value", () => {
    for (const value of ["https://abc.supabase.co/rest/v1/", "https://abc.supabase.co/?x=1"]) {
      const parse = () => parsePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: value });
      expect(parse).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
      expect(parse).toThrow(/project URL only/);
      expect(parse).not.toThrow(/abc\.supabase/);
    }
  });

  it("requires https for the map tile URL", () => {
    expect(() =>
      parsePublicEnv({ NEXT_PUBLIC_MAP_TILE_URL: "http://tiles.example.com/{z}/{x}/{y}.png" }),
    ).toThrow(/must start with https/);
  });
});

describe("parseServerEnv", () => {
  it("rejects a short IP hash secret without echoing its value", () => {
    const secret = "too-short-secret";
    let message = "";
    try {
      parseServerEnv({ IP_HASH_SECRET: secret });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toMatch(/IP_HASH_SECRET/);
    expect(message).not.toContain(secret);
  });

  it("accepts a 32+ character IP hash secret", () => {
    const secret = "x".repeat(32);
    expect(parseServerEnv({ IP_HASH_SECRET: secret }).IP_HASH_SECRET).toBe(secret);
  });
});

describe("resolveSiteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://zbritje.example",
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "student-deals-map.vercel.app",
      }).origin,
    ).toBe("https://zbritje.example");
  });

  it("uses the Vercel production domain in production", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "student-deals-map.vercel.app",
        VERCEL_URL: "student-deals-map-abc123.vercel.app",
      }).origin,
    ).toBe("https://student-deals-map.vercel.app");
  });

  it("uses the deployment URL on previews", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "student-deals-map.vercel.app",
        VERCEL_URL: "student-deals-map-abc123.vercel.app",
      }).origin,
    ).toBe("https://student-deals-map-abc123.vercel.app");
  });

  it("falls back to localhost", () => {
    expect(resolveSiteUrl({}).origin).toBe("http://localhost:3000");
  });

  it("throws on an invalid explicit site URL", () => {
    expect(() => resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SITE_URL/,
    );
  });
});
