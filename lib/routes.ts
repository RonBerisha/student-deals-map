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

type DiscoveryParams = { readonly q?: string | undefined; readonly kategoria?: string | undefined };

type RawSearchParams = Readonly<Record<string, string | string[] | undefined>>;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Untrusted URL input → bounded discovery filters. Invalid values are dropped, never echoed raw. */
export function parseDiscoveryParams(params: RawSearchParams): {
  readonly q: string | undefined;
  readonly kategoria: string | undefined;
} {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const kategoria = first(params.kategoria)?.trim().toLowerCase();
  return {
    q,
    kategoria: kategoria && kategoria.length <= 60 && SLUG.test(kategoria) ? kategoria : undefined,
  };
}

/** `/ofertat?q=…&kategoria=…` (URL state, CLAUDE.md architecture rules). Empty values are dropped. */
export function discoveryHref(pathname: string, params: DiscoveryParams): string {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.kategoria) search.set("kategoria", params.kategoria);
  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}
