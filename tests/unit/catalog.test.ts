import { describe, expect, it } from "vitest";

import {
  buildMockCatalog,
  findBusiness,
  findCategory,
  listActiveDeals,
  listMapBusinesses,
} from "@/lib/mock/catalog";
import { isWithinPrishtina } from "@/lib/geo";
import { isDealActiveOn } from "@/lib/deals/status";

const today = "2026-12-15";
const catalog = buildMockCatalog(today);

describe("demo data integrity", () => {
  it("has unique ids and valid slugs", () => {
    const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
    for (const list of [catalog.categories, catalog.businesses]) {
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
      expect(new Set(list.map((item) => item.slug)).size).toBe(list.length);
      for (const item of list) expect(item.slug).toMatch(slug);
    }
  });

  it("places every business in Prishtinë with an existing category", () => {
    for (const business of catalog.businesses) {
      expect(isWithinPrishtina(business.latitude, business.longitude)).toBe(true);
      expect(catalog.categories.some((c) => c.id === business.categoryId)).toBe(true);
    }
  });

  it("uses only placeholder contact details", () => {
    for (const business of catalog.businesses) {
      if (business.websiteUrl) expect(business.websiteUrl).toMatch(/^https:\/\/example\.com\//);
      if (business.phone) expect(business.phone).toMatch(/^\+383 38 000 0\d\d$/);
    }
  });

  it("covers every display state, including hidden ones", () => {
    const states = catalog.deals.map((deal) => isDealActiveOn(deal, today));
    expect(states).toContain(false); // expired and not-yet-started examples
    const active = listActiveDeals(catalog, today);
    expect(active.some((d) => d.verification === "recent")).toBe(true);
    expect(active.some((d) => d.verification === "stale")).toBe(true);
    expect(active.some((d) => d.expiry === "soon")).toBe(true);
    expect(active.some((d) => d.expiry === "none")).toBe(true);
  });
});

describe("listActiveDeals", () => {
  it("never returns expired or not-yet-started deals (FR-9)", () => {
    const active = listActiveDeals(catalog, today);
    expect(active.every((deal) => isDealActiveOn(deal, today))).toBe(true);
    expect(active.find((deal) => deal.id === "deal-06")).toBeUndefined(); // expired
    expect(active.find((deal) => deal.id === "deal-09")).toBeUndefined(); // starts later
  });

  it("sorts by most recent verification", () => {
    const active = listActiveDeals(catalog, today);
    const times = active.map((deal) => deal.lastVerifiedAt);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("searches business, offer, category and neighbourhood without diacritics", () => {
    expect(
      listActiveDeals(catalog, today, { query: "cajtore" }).map((d) => d.business.slug),
    ).toEqual(["cajtore-lekura"]);
    expect(
      listActiveDeals(catalog, today, { query: "arberi" }).map((d) => d.business.slug),
    ).toEqual(["palestra-forca"]);
    expect(listActiveDeals(catalog, today, { query: "zzzz" })).toEqual([]);
  });

  it("filters by category and combines with search", () => {
    const food = listActiveDeals(catalog, today, { categorySlug: "ushqim" });
    expect(food.length).toBeGreaterThan(0);
    expect(food.every((deal) => deal.category.slug === "ushqim")).toBe(true);
    expect(
      listActiveDeals(catalog, today, { categorySlug: "ushqim", query: "pizzeria" }),
    ).toHaveLength(1);
    expect(listActiveDeals(catalog, today, { categorySlug: "nuk-ekziston" })).toEqual([]);
  });
});

describe("lookups", () => {
  it("finds categories and businesses by slug", () => {
    expect(findCategory(catalog, "kafene")?.name).toBe("Kafene");
    expect(findCategory(catalog, "x")).toBeNull();
    const business = findBusiness(catalog, "kafe-fakulteti", today);
    expect(business?.deals.map((d) => d.id)).toEqual(["deal-01", "deal-02"]);
    expect(findBusiness(catalog, "nuk-ekziston", today)).toBeNull();
  });

  it("lists only businesses with active deals on the map", () => {
    const map = listMapBusinesses(catalog, today);
    expect(map.every((business) => business.deals.length > 0)).toBe(true);
    expect(new Set(map.map((b) => b.id)).size).toBe(map.length);
  });
});
