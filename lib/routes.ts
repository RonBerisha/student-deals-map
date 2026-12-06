/** Public route builders (Albanian ASCII paths, D-08). Query values are URL-encoded. */

export const routes = {
  home: "/",
  deals: "/ofertat",
  map: "/harta",
  submit: "/shto-oferte",
  about: "/rreth-nesh",
  privacy: "/privatesia",
  terms: "/kushtet",
} as const;

export function businessPath(slug: string): string {
  return `/bizneset/${encodeURIComponent(slug)}`;
}

export function categoryPath(slug: string): string {
  return `/kategorite/${encodeURIComponent(slug)}`;
}

/**
 * Discovery state kept in the URL (CLAUDE.md architecture rules):
 * `q` search, `kategoria` category slug, `afer=1` nearby mode, `faqe` page (≥ 2).
 * Nearby mode never carries coordinates: the location stays in the browser (ADR-025).
 */
export type DiscoveryParams = {
  readonly q?: string | undefined;
  readonly kategoria?: string | undefined;
  readonly afer?: boolean | undefined;
  readonly faqe?: number | undefined;
};

type RawSearchParams = Readonly<Record<string, string | string[] | undefined>>;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Highest page reachable through `faqe`: 10 × 100 results, the same bound as nearby mode. */
export const MAX_PAGE = 10;

/** Untrusted URL input → bounded discovery filters. Invalid values are dropped, never echoed raw. */
export function parseDiscoveryParams(params: RawSearchParams): {
  readonly q: string | undefined;
  readonly kategoria: string | undefined;
  readonly afer: boolean;
  readonly faqe: number;
} {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const kategoria = first(params.kategoria)?.trim().toLowerCase();
  const page = Number.parseInt(first(params.faqe) ?? "", 10);
  return {
    q,
    kategoria: kategoria && kategoria.length <= 60 && SLUG.test(kategoria) ? kategoria : undefined,
    afer: first(params.afer) === "1",
    faqe: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

/** `/ofertat?q=…&kategoria=…&afer=1&faqe=2`. Empty, false and first-page values are dropped. */
export function discoveryHref(pathname: string, params: DiscoveryParams): string {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.kategoria) search.set("kategoria", params.kategoria);
  if (params.afer) search.set("afer", "1");
  if (params.faqe && params.faqe > 1) search.set("faqe", String(params.faqe));
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
