/**
 * Collects up to `cap` rows from a paged source (e.g. `search_deals`, max 100 rows per call).
 * Stops early when a page comes back short, so small result sets cost a single call.
 */
export async function collectPages<T>(
  fetchPage: (skip: number, limit: number) => Promise<readonly T[]>,
  cap: number,
  pageSize: number,
): Promise<T[]> {
  const rows: T[] = [];
  while (rows.length < cap) {
    const limit = Math.min(pageSize, cap - rows.length);
    const page = await fetchPage(rows.length, limit);
    rows.push(...page);
    if (page.length < limit) break;
  }
  return rows;
}
