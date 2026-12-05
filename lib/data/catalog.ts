import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { BusinessView, Category, DealView } from "@/types/domain";
import { isDemoDataAllowed } from "@/lib/env";
import {
  findBusinessBySlug,
  listBusinessSlugs,
  listCategories,
  searchDeals,
} from "@/lib/db/catalog";
import { groupDealsByBusiness } from "@/lib/db/mappers";
import { toLocalIsoDate } from "@/lib/utils/dates";

/**
 * Public read API used by pages (signatures unchanged since Milestone 3). Data comes from
 * Supabase through `lib/db` (anon client, RLS). Each function is cached with `'use cache'`,
 * bounded by `cacheLife("hours")` and tagged for revalidation by admin mutations (Milestone 7).
 *
 * "Today" is computed inside the cached scope (PROJECT_PLAN §5.4). Until real data exists, the
 * production deployment reads nothing at all (ADR-017): the database only holds demo seed data.
 */

export type DealFilters = {
  readonly query?: string | undefined;
  readonly categorySlug?: string | undefined;
};

/** One page of list and map results (`search_deals` caps a call at 100 rows). */
const MAX_RESULTS = 100;

/**
 * Nearby mode sorts in the browser (ADR-025), so it needs every match rather than the first page.
 * Bounded so a runaway catalogue cannot produce an unbounded response.
 */
export const MAX_NEARBY_RESULTS = 1000;

function today(): string {
  return toLocalIsoDate(new Date());
}

/** Every public match, fetched in pages of 100, up to `MAX_NEARBY_RESULTS`. */
async function searchAllDeals(filters: DealFilters, isoToday: string): Promise<DealView[]> {
  const all: DealView[] = [];
  while (all.length < MAX_NEARBY_RESULTS) {
    const page = await searchDeals({ ...filters, limit: MAX_RESULTS, skip: all.length }, isoToday);
    all.push(...page);
    if (page.length < MAX_RESULTS) break;
  }
  return all;
}

function readsAllowed(): boolean {
  return isDemoDataAllowed(process.env);
}

export async function getCategories(): Promise<readonly Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return readsAllowed() ? listCategories() : [];
}

export async function getCategory(slug: string): Promise<Category | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function getCategorySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return (await getCategories()).map((category) => category.slug);
}

export async function getActiveDeals(filters: DealFilters = {}): Promise<DealView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("deals");
  if (!readsAllowed()) return [];
  return searchDeals({ ...filters, limit: MAX_RESULTS }, today());
}

/** Nearby mode (FR-5): every matching public offer, for distance sorting in the browser. */
export async function getAllActiveDeals(filters: DealFilters = {}): Promise<DealView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("deals");
  if (!readsAllowed()) return [];
  return searchAllDeals(filters, today());
}

export async function getLatestVerifiedDeals(limit: number): Promise<DealView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("deals");
  if (!readsAllowed()) return [];
  return searchDeals({ limit }, today());
}

export async function getBusiness(slug: string): Promise<BusinessView | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses", "deals");
  if (!readsAllowed()) return null;
  return findBusinessBySlug(slug, today());
}

export async function getBusinessSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses");
  return readsAllowed() ? listBusinessSlugs() : [];
}

/**
 * Map markers and list. Every match is loaded (up to `MAX_NEARBY_RESULTS`): a business must not
 * vanish from the map because its offers fell past the first page.
 */
export async function getMapBusinesses(filters: DealFilters = {}): Promise<BusinessView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses", "deals");
  if (!readsAllowed()) return [];
  return groupDealsByBusiness(await searchAllDeals(filters, today()));
}
