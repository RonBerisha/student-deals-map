/**
 * Pure queries over the demo data, evaluated against an explicit `today` (Europe/Belgrade).
 * Same shapes and visibility rules as the Milestone 4 database layer, so pages do not change
 * when the source switches to Supabase.
 */

import type { Business, BusinessView, Category, Deal, DealView } from "@/types/domain";
import { getExpiryState, getVerificationState, isDealActiveOn } from "@/lib/deals/status";
import { addDays } from "@/lib/utils/dates";
import { matchesSearch } from "@/lib/utils/text";
import { mockBusinesses, mockCategories, mockDealSeeds } from "@/lib/mock/data";

export type Catalog = {
  readonly categories: readonly Category[];
  readonly businesses: readonly Business[];
  readonly deals: readonly Deal[];
};

export type DealFilters = {
  readonly query?: string | undefined;
  readonly categorySlug?: string | undefined;
};

export function buildMockCatalog(today: string): Catalog {
  const deals: Deal[] = mockDealSeeds.map((seed, index) => ({
    id: seed.id,
    businessId: seed.businessId,
    title: seed.title,
    description: seed.description,
    discountType: seed.discountType,
    discountValue: seed.discountValue,
    conditions: seed.conditions,
    requiresStudentId: seed.requiresStudentId,
    scheduleNote: seed.scheduleNote,
    startsAt: seed.startsInDays === null ? null : addDays(today, seed.startsInDays),
    expiresAt: seed.expiresInDays === null ? null : addDays(today, seed.expiresInDays),
    // 09:00 UTC is 10:00/11:00 in Prishtinë, safely inside the same calendar day.
    lastVerifiedAt: `${addDays(today, -seed.verifiedDaysAgo)}T09:00:00.000Z`,
    sortOrder: index,
  }));
  return {
    categories: [...mockCategories].sort((a, b) => a.sortOrder - b.sortOrder),
    businesses: mockBusinesses,
    deals,
  };
}

function toDealView(catalog: Catalog, deal: Deal, today: string): DealView | null {
  const business = catalog.businesses.find((b) => b.id === deal.businessId);
  const category = business && catalog.categories.find((c) => c.id === business.categoryId);
  if (!business || !category) return null;
  return {
    ...deal,
    business,
    category,
    verification: getVerificationState(deal.lastVerifiedAt, today),
    expiry: getExpiryState(deal.expiresAt, today),
  };
}

/** Active deals (FR-9), most recently verified first. */
export function listActiveDeals(
  catalog: Catalog,
  today: string,
  filters: DealFilters = {},
): DealView[] {
  const query = filters.query?.trim() ?? "";
  return catalog.deals
    .filter((deal) => isDealActiveOn(deal, today))
    .map((deal) => toDealView(catalog, deal, today))
    .filter((deal): deal is DealView => deal !== null)
    .filter((deal) => !filters.categorySlug || deal.category.slug === filters.categorySlug)
    .filter((deal) =>
      matchesSearch(query, [
        deal.title,
        deal.business.name,
        deal.category.name,
        deal.business.neighborhood,
      ]),
    )
    .sort((a, b) => b.lastVerifiedAt.localeCompare(a.lastVerifiedAt) || a.sortOrder - b.sortOrder);
}

export function findCategory(catalog: Catalog, slug: string): Category | null {
  return catalog.categories.find((c) => c.slug === slug) ?? null;
}

export function findBusiness(catalog: Catalog, slug: string, today: string): BusinessView | null {
  const business = catalog.businesses.find((b) => b.slug === slug);
  const category = business && catalog.categories.find((c) => c.id === business.categoryId);
  if (!business || !category) return null;
  const deals = listActiveDeals(catalog, today)
    .filter((deal) => deal.businessId === business.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return { ...business, category, deals };
}

/** Businesses with at least one active deal, for map markers (FR-1). */
export function listMapBusinesses(
  catalog: Catalog,
  today: string,
  filters: DealFilters = {},
): BusinessView[] {
  const deals = listActiveDeals(catalog, today, filters);
  const byBusiness = new Map<string, DealView[]>();
  for (const deal of deals) {
    byBusiness.set(deal.businessId, [...(byBusiness.get(deal.businessId) ?? []), deal]);
  }
  return [...byBusiness.values()].flatMap((businessDeals) => {
    const first = businessDeals[0];
    return first ? [{ ...first.business, category: first.category, deals: businessDeals }] : [];
  });
}
