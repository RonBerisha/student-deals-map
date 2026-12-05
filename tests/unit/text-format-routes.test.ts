import { describe, expect, it } from "vitest";

import { matchesSearch, normalizeForSearch, slugify } from "@/lib/utils/text";
import { formatDate, formatDiscount, formatEuro, formatNumber, telHref } from "@/lib/i18n/format";
import { MAX_PAGE, businessPath, discoveryHref, parseDiscoveryParams } from "@/lib/routes";
import { googleMapsDirectionsUrl, isWithinPrishtina, PRISHTINA_CENTER } from "@/lib/geo";

describe("search normalisation (S-03)", () => {
  it("folds Albanian diacritics and case", () => {
    expect(normalizeForSearch("  Çajtore   LËKURA ")).toBe("cajtore lekura");
  });

  it("matches without diacritics, across fields, all terms required", () => {
    expect(matchesSearch("cajtore", ["Çajtore Lëkura"])).toBe(true);
    expect(matchesSearch("prishtine", ["Qendër", "Prishtinë"])).toBe(true);
    expect(matchesSearch("kafe qender", ["Kafe Fakulteti", "Qendër"])).toBe(true);
    expect(matchesSearch("kafe dardania", ["Kafe Fakulteti", "Qendër"])).toBe(false);
    expect(matchesSearch("", ["anything"])).toBe(true);
    expect(matchesSearch("x", [null])).toBe(false);
  });
});

describe("slugify (Albanian transliteration)", () => {
  it("produces lower-case ASCII slugs", () => {
    expect(slugify("Çajtore Lëkura")).toBe("cajtore-lekura");
    expect(slugify("  Kafe & Libra, Nr. 2! ")).toBe("kafe-libra-nr-2");
    expect(slugify("Ëë Çç")).toBe("ee-cc");
  });
});

describe("Albanian formatting", () => {
  it("formats calendar dates and timestamps in Europe/Belgrade", () => {
    expect(formatDate("2026-12-15")).toBe("15 dhjetor 2026");
    expect(formatDate("2026-01-01")).toBe("1 janar 2026");
    // Late UTC evening is the next day in Prishtinë.
    expect(formatDate("2026-11-30T23:30:00Z")).toBe("1 dhjetor 2026");
  });

  it("formats numbers and euros like the sq locale", () => {
    expect(formatNumber(1250.5, 2)).toBe("1 250,50");
    expect(formatEuro(2)).toBe("2 €");
    expect(formatEuro(4.5)).toBe("4,50 €");
    expect(formatEuro(0.03)).toBe("0,03 €");
  });

  it("formats each discount type", () => {
    expect(formatDiscount("percentage", 20)).toBe("-20%");
    expect(formatDiscount("percentage", 12.5)).toBe("-12,5%");
    expect(formatDiscount("fixed_amount", 1)).toBe("-1 €");
    expect(formatDiscount("special_price", 2.5)).toBe("2,50 €");
    expect(formatDiscount("free_item", null)).toBe("Falas");
    expect(formatDiscount("other", null)).toBe("Ofertë");
    expect(formatDiscount("percentage", null)).toBe("Ofertë");
  });

  it("builds tel: links with digits only", () => {
    expect(telHref("+383 38 000 001")).toBe("tel:+38338000001");
    expect(telHref("(038) 000-001")).toBe("tel:038000001");
  });
});

describe("routes and URL state", () => {
  it("encodes path segments and drops empty params", () => {
    expect(businessPath("kafe fakulteti")).toBe("/bizneset/kafe%20fakulteti");
    expect(discoveryHref("/ofertat", { q: "  çaj ", kategoria: "kafene" })).toBe(
      "/ofertat?q=%C3%A7aj&kategoria=kafene",
    );
    expect(discoveryHref("/ofertat", { q: "   " })).toBe("/ofertat");
  });

  it("bounds untrusted search params", () => {
    expect(parseDiscoveryParams({ q: ["kafe", "x"], kategoria: "Kafene" })).toEqual({
      q: "kafe",
      kategoria: "kafene",
      afer: false,
      faqe: 1,
    });
    expect(parseDiscoveryParams({ q: "a".repeat(300) }).q).toHaveLength(100);
    expect(parseDiscoveryParams({ kategoria: "<script>" }).kategoria).toBeUndefined();
    expect(parseDiscoveryParams({ kategoria: "../etc" }).kategoria).toBeUndefined();
    expect(parseDiscoveryParams({ q: "   " }).q).toBeUndefined();
  });

  it("parses nearby mode and the page number", () => {
    expect(parseDiscoveryParams({ afer: "1" }).afer).toBe(true);
    expect(parseDiscoveryParams({ afer: "true" }).afer).toBe(false);
    expect(parseDiscoveryParams({ faqe: "3" }).faqe).toBe(3);
    for (const bad of ["0", "-2", "abc", ""]) {
      expect(parseDiscoveryParams({ faqe: bad }).faqe).toBe(1);
    }
    expect(parseDiscoveryParams({ faqe: "99999" }).faqe).toBe(MAX_PAGE);
  });

  it("writes nearby mode and pages > 1 only", () => {
    expect(discoveryHref("/ofertat", { kategoria: "kafene", afer: true, faqe: 2 })).toBe(
      "/ofertat?kategoria=kafene&afer=1&faqe=2",
    );
    expect(discoveryHref("/harta", { afer: false, faqe: 1 })).toBe("/harta");
  });
});

describe("geo", () => {
  it("builds key-less Google Maps directions links (FR-10)", () => {
    expect(googleMapsDirectionsUrl(42.6629, 21.1655)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=42.662900%2C21.165500",
    );
  });

  it("checks the Prishtinë bounding area", () => {
    expect(isWithinPrishtina(PRISHTINA_CENTER.latitude, PRISHTINA_CENTER.longitude)).toBe(true);
    expect(isWithinPrishtina(41.3275, 19.8187)).toBe(false); // Tirana
  });
});
