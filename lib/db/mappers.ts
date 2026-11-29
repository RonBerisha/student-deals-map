import type { Business, BusinessView, Category, Deal, DealView } from "@/types/domain";
import type {
  BusinessWithRelationsRow,
  CategoryRow,
  DealRow,
  SearchDealRow,
} from "@/lib/validation/catalog";
import { getExpiryState, getVerificationState } from "@/lib/deals/status";

/** Pure row → domain mapping (already Zod-validated rows). Derived states use `today`. */

export function categoryFromRow(row: CategoryRow): Category {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

function dealFromRow(row: DealRow): Deal {
  return {
    id: row.id,
    businessId: row.business_id,
    title: row.title,
    description: row.description,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    conditions: row.conditions,
    requiresStudentId: row.requires_student_id,
    scheduleNote: row.schedule_note,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    lastVerifiedAt: row.last_verified_at,
    sortOrder: row.sort_order,
  };
}

function withStates(deal: Deal, business: Business, category: Category, today: string): DealView {
  return {
    ...deal,
    business,
    category,
    verification: getVerificationState(deal.lastVerifiedAt, today),
    expiry: getExpiryState(deal.expiresAt, today),
  };
}

export function dealViewFromSearchRow(row: SearchDealRow, today: string): DealView {
  const category: Category = {
    id: row.category_id,
    slug: row.category_slug,
    name: row.category_name,
    description: row.category_description,
    icon: row.category_icon,
    sortOrder: row.category_sort_order,
  };
  const business: Business = {
    id: row.business_id,
    categoryId: row.category_id,
    slug: row.business_slug,
    name: row.business_name,
    description: row.business_description,
    address: row.address,
    neighborhood: row.neighborhood,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone,
    email: row.email,
    websiteUrl: row.website_url,
    instagramHandle: row.instagram_handle,
    openingHours: row.opening_hours,
  };
  const deal = dealFromRow({
    id: row.deal_id,
    business_id: row.business_id,
    title: row.deal_title,
    description: row.deal_description,
    discount_type: row.discount_type,
    discount_value: row.discount_value,
    conditions: row.conditions,
    requires_student_id: row.requires_student_id,
    schedule_note: row.schedule_note,
    starts_at: row.starts_at,
    expires_at: row.expires_at,
    last_verified_at: row.last_verified_at,
    sort_order: row.deal_sort_order,
  });
  return withStates(deal, business, category, today);
}

/** Null when the business has no visible category (e.g. the category was deactivated). */
export function businessViewFromRow(
  row: BusinessWithRelationsRow,
  today: string,
): BusinessView | null {
  if (!row.category) return null;
  const category = categoryFromRow(row.category);
  const business: Business = {
    id: row.id,
    categoryId: row.category_id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    address: row.address,
    neighborhood: row.neighborhood,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    phone: row.phone,
    email: row.email,
    websiteUrl: row.website_url,
    instagramHandle: row.instagram_handle,
    openingHours: row.opening_hours,
  };
  const deals = row.deals
    .map((dealRow) => withStates(dealFromRow(dealRow), business, category, today))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return { ...business, category, deals };
}

/** Group a deal list into map businesses (businesses with at least one deal, FR-1). */
export function groupDealsByBusiness(deals: readonly DealView[]): BusinessView[] {
  const groups = new Map<string, DealView[]>();
  for (const deal of deals) {
    groups.set(deal.businessId, [...(groups.get(deal.businessId) ?? []), deal]);
  }
  return [...groups.values()].flatMap((businessDeals) => {
    const first = businessDeals[0];
    return first ? [{ ...first.business, category: first.category, deals: businessDeals }] : [];
  });
}
