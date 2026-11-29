import { describe, expect, it } from "vitest";

import { isDemoDataAllowed } from "@/lib/env";
import { resolveTileConfig } from "@/lib/map/tiles";
import { buildContentSecurityPolicy } from "@/lib/security/headers";

describe("isDemoDataAllowed (ADR-017)", () => {
  it("blocks demo data only on the Vercel production deployment", () => {
    expect(isDemoDataAllowed({ VERCEL_ENV: "production" })).toBe(false);
    expect(isDemoDataAllowed({ VERCEL_ENV: "preview" })).toBe(true);
    expect(isDemoDataAllowed({})).toBe(true);
  });
});

describe("resolveTileConfig (D-02)", () => {
  const maptiler = "https://api.maptiler.com/maps/dataviz-light/{z}/{x}/{y}.png?key={key}";

  it("uses the configured provider with its key", () => {
    const config = resolveTileConfig({ tileUrl: maptiler, apiKey: "abc", isDevelopment: false });
    expect(config?.url).toBe("https://api.maptiler.com/maps/dataviz-light/{z}/{x}/{y}.png?key=abc");
    expect(config?.origin).toBe("https://api.maptiler.com");
    expect(config?.attribution).toContain("OpenStreetMap");
  });

  it("refuses a template whose key is missing", () => {
    expect(
      resolveTileConfig({ tileUrl: maptiler, apiKey: undefined, isDevelopment: false }),
    ).toBeNull();
  });

  it("rejects TileJSON and style URLs that Leaflet cannot use as tiles", () => {
    for (const tileUrl of [
      "https://api.maptiler.com/maps/dataviz-v4/256/tiles.json?key={key}",
      "https://api.maptiler.com/maps/dataviz-v4/style.json?key={key}",
    ]) {
      expect(resolveTileConfig({ tileUrl, apiKey: "abc", isDevelopment: false })).toBeNull();
    }
  });

  it("falls back to OpenStreetMap only in development", () => {
    expect(
      resolveTileConfig({ tileUrl: undefined, apiKey: undefined, isDevelopment: true })?.origin,
    ).toBe("https://tile.openstreetmap.org");
    expect(
      resolveTileConfig({ tileUrl: undefined, apiKey: undefined, isDevelopment: false }),
    ).toBeNull();
    expect(
      resolveTileConfig({
        tileUrl: "http://insecure/{z}",
        apiKey: undefined,
        isDevelopment: false,
      }),
    ).toBeNull();
  });
});

describe("CSP image origins", () => {
  it("adds well-formed https origins to img-src", () => {
    expect(
      buildContentSecurityPolicy({ isDev: false, imageOrigins: ["https://api.maptiler.com"] }),
    ).toContain("img-src 'self' blob: data: https://api.maptiler.com;");
  });

  it("ignores anything that could inject directives", () => {
    const csp = buildContentSecurityPolicy({
      isDev: false,
      imageOrigins: [
        "https://ok.example; script-src *",
        "http://plain.example",
        "*",
        "https://a.example/path",
      ],
    });
    expect(csp).toContain("img-src 'self' blob: data:;");
    expect(csp).not.toContain("script-src *");
    expect(csp).not.toContain("plain.example");
  });
});
