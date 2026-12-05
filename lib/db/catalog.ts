import "server-only";

import type { BusinessView, Category, DealView } from "@/types/domain";
import { getPublicClient } from "@/lib/supabase/public";
import {
  businessWithRelationsSchema,
  categoryRowSchema,
  searchDealRowSchema,
} from "@/lib/validation/catalog";
import { businessViewFromRow, categoryFromRow, dealViewFromSearchRow } from "@/lib/db/mappers";

/**
 * Typed public catalog queries (the only module that queries Supabase tables/RPCs for the public
 * site, CLAUDE.md architecture rules). Columns are always listed explicitly: internal columns are
 * not granted to `anon`, so `select *` would be refused.
 */

const CATEGORY_COLUMNS = "id, slug, name, description, icon, sort_order";
const DEAL_COLUMNS =
  "id, business_id, title, description, discount_type, discount_value, conditions, " +
  "requires_student_id, schedule_note, starts_at, expires_at, last_verified_at, sort_order";
const BUSINESS_COLUMNS =
  "id, category_id, slug, name, description, address, neighborhood, city, latitude, longitude, " +
  "phone, email, website_url, instagram_handle, opening_hours";

export class CatalogQueryError extends Error {
  constructor(operation: string, code: string | undefined, status: number) {
    // Codes only: no query values or row data in messages or logs. The HTTP status tells
    // configuration problems (401 bad key, 0 unreachable URL) apart from database errors.
    super(`Catalog query "${operation}" failed (${code ? `${code}, ` : ""}HTTP ${status})`);
    this.name = "CatalogQueryError";
  }
}

export async function listCategories(): Promise<Category[]> {
  const { data, error, status } = await getPublicClient()
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .order("sort_order");
  if (error) throw new CatalogQueryError("listCategories", error.code, status);
  return categoryRowSchema.array().parse(data).map(categoryFromRow);
}

export type SearchOptions = {
  readonly query?: string | undefined;
  readonly categorySlug?: string | undefined;
  readonly limit?: number;
  /** Rows to skip (paging); `search_deals` returns at most 100 rows per call. */
  readonly skip?: number;
};

/** Public deals via `search_deals()` (RLS + explicit public filter in SQL). */
export async function searchDeals(options: SearchOptions, today: string): Promise<DealView[]> {
  const { data, error, status } = await getPublicClient().rpc("search_deals", {
    q: options.query ?? "",
    category: options.categorySlug ?? undefined,
    max_results: options.limit ?? 100,
    skip: options.skip ?? 0,
  });
  if (error) throw new CatalogQueryError("searchDeals", error.code, status);
  return searchDealRowSchema
    .array()
    .parse(data)
    .map((row) => dealViewFromSearchRow(row, today));
}

export async function findBusinessBySlug(
  slug: string,
  today: string,
): Promise<BusinessView | null> {
  const { data, error, status } = await getPublicClient()
    .from("businesses")
    .select(`${BUSINESS_COLUMNS}, category:categories(${CATEGORY_COLUMNS}), deals(${DEAL_COLUMNS})`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new CatalogQueryError("findBusinessBySlug", error.code, status);
  if (!data) return null;
  return businessViewFromRow(businessWithRelationsSchema.parse(data), today);
}

export async function listBusinessSlugs(): Promise<string[]> {
  const { data, error, status } = await getPublicClient()
    .from("businesses")
    .select("slug")
    .order("slug");
  if (error) throw new CatalogQueryError("listBusinessSlugs", error.code, status);
  return data.map((row) => row.slug);
}
