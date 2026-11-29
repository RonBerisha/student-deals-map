/**
 * Text normalisation shared by search and slugs. Albanian ë/ç (and any other diacritics) fold
 * to plain ASCII so "cajtore" matches "Çajtore" and "prishtine" matches "Prishtinë" (S-03).
 * Milestone 5 moves search into Postgres (`unaccent` + `pg_trgm`); this mirrors it for mock data.
 */
export function normalizeForSearch(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Lower-case ASCII slug with Albanian transliteration (ë→e, ç→c), e.g. "Çajtore Lëkura" → "cajtore-lekura". */
export function slugify(value: string): string {
  return normalizeForSearch(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Every whitespace-separated term of `query` appears in at least one of `fields`. */
export function matchesSearch(query: string, fields: ReadonlyArray<string | null>): boolean {
  const terms = normalizeForSearch(query).split(" ").filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = fields
    .filter((field): field is string => field !== null)
    .map(normalizeForSearch)
    .join(" ");
  return terms.every((term) => haystack.includes(term));
}
