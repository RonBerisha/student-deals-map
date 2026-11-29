import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { BusinessView, Category, DealView } from "@/types/domain";
import { isDemoDataAllowed } from "@/lib/env";
import {
  buildMockCatalog,
  findBusiness,
  findCategory,
  listActiveDeals,
  listMapBusinesses,
  type Catalog,
  type DealFilters,
} from "@/lib/mock/catalog";
import { toLocalIsoDate } from "@/lib/utils/dates";

/**
 * Public read API used by pages. Milestone 3 serves demo data; Milestone 4 replaces the bodies
 * with `lib/db` queries (same signatures, same cache tags) — pages do not change.
 *
 * "Today" is computed inside the cached scope, so each entry is bounded by `cacheLife("hours")`
 * (PROJECT_PLAN §5.4). Search params are read by pages and passed in as plain arguments.
 */

function today(): string {
  return toLocalIsoDate(new Date());
}

const EMPTY_CATALOG: Catalog = { categories: [], businesses: [], deals: [] };

/** Demo data never reaches the production deployment (ADR-017). */
function catalogFor(date: string): Catalog {
  return isDemoDataAllowed(process.env) ? buildMockCatalog(date) : EMPTY_CATALOG;
}

export async function getCategories(): Promise<readonly Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return catalogFor(today()).categories;
}

export async function getCategory(slug: string): Promise<Category | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return findCategory(catalogFor(today()), slug);
}

export async function getActiveDeals(filters: DealFilters = {}): Promise<DealView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("deals");
  const date = today();
  return listActiveDeals(catalogFor(date), date, filters);
}

export async function getLatestVerifiedDeals(limit: number): Promise<DealView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("deals");
  const date = today();
  return listActiveDeals(catalogFor(date), date).slice(0, limit);
}

export async function getBusiness(slug: string): Promise<BusinessView | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses", "deals");
  const date = today();
  return findBusiness(catalogFor(date), slug, date);
}

export async function getBusinessSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses");
  return catalogFor(today()).businesses.map((b) => b.slug);
}

export async function getCategorySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  return catalogFor(today()).categories.map((c) => c.slug);
}

export async function getMapBusinesses(filters: DealFilters = {}): Promise<BusinessView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("businesses", "deals");
  const date = today();
  return listMapBusinesses(catalogFor(date), date, filters);
}
