import { z } from "zod";

import type { CategoryIcon, Weekday } from "@/types/domain";

/**
 * Shapes of catalog rows as they come from Supabase. Rows are parsed, not cast: generated types
 * cannot express which function result columns are nullable, and jsonb columns (opening hours)
 * need a real shape check. Invalid optional data degrades (e.g. hours → null) instead of crashing.
 */

export const CATEGORY_ICONS = [
  "utensils",
  "coffee",
  "book",
  "dumbbell",
  "scissors",
  "shirt",
  "laptop",
  "film",
  "printer",
] as const satisfies readonly CategoryIcon[];

/** Unknown icon keys fall back to a neutral icon rather than breaking the page. */
export const categoryIconSchema = z.enum(CATEGORY_ICONS).catch("book");

const WEEKDAYS = [
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
  "sun",
] as const satisfies readonly Weekday[];
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const openingHoursSchema = z.partialRecord(
  z.enum(WEEKDAYS),
  z.array(z.tuple([time, time])).max(4),
);

/** Opening hours are optional: anything malformed becomes null (no hours shown). */
export const nullableOpeningHoursSchema = openingHoursSchema.nullable().catch(null);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const categoryRowSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  icon: categoryIconSchema,
  sort_order: z.number().int(),
});

export const dealRowSchema = z.object({
  id: z.uuid(),
  business_id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  discount_type: z.enum(["percentage", "fixed_amount", "special_price", "free_item", "other"]),
  discount_value: z.number().nullable(),
  conditions: z.string().nullable(),
  requires_student_id: z.boolean(),
  schedule_note: z.string().nullable(),
  starts_at: isoDate.nullable(),
  expires_at: isoDate.nullable(),
  last_verified_at: z.string(),
  sort_order: z.number().int(),
});

const businessFields = {
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  address: z.string(),
  neighborhood: z.string().nullable(),
  city: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  website_url: z.string().nullable(),
  instagram_handle: z.string().nullable(),
  opening_hours: nullableOpeningHoursSchema,
};

/** `businesses` with its category and (RLS-filtered, public-only) deals embedded. */
export const businessWithRelationsSchema = z.object({
  ...businessFields,
  category_id: z.uuid(),
  category: categoryRowSchema.nullable(),
  deals: z.array(dealRowSchema),
});

/** One row of `public.search_deals()`. */
export const searchDealRowSchema = z.object({
  deal_id: z.uuid(),
  deal_title: z.string(),
  deal_description: z.string().nullable(),
  discount_type: dealRowSchema.shape.discount_type,
  discount_value: z.number().nullable(),
  conditions: z.string().nullable(),
  requires_student_id: z.boolean(),
  schedule_note: z.string().nullable(),
  starts_at: isoDate.nullable(),
  expires_at: isoDate.nullable(),
  last_verified_at: z.string(),
  deal_sort_order: z.number().int(),
  business_id: z.uuid(),
  business_slug: z.string(),
  business_name: z.string(),
  business_description: z.string().nullable(),
  address: z.string(),
  neighborhood: z.string().nullable(),
  city: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  website_url: z.string().nullable(),
  instagram_handle: z.string().nullable(),
  opening_hours: nullableOpeningHoursSchema,
  category_id: z.uuid(),
  category_slug: z.string(),
  category_name: z.string(),
  category_description: z.string().nullable(),
  category_icon: categoryIconSchema,
  category_sort_order: z.number().int(),
});

export type CategoryRow = z.infer<typeof categoryRowSchema>;
export type DealRow = z.infer<typeof dealRowSchema>;
export type BusinessWithRelationsRow = z.infer<typeof businessWithRelationsSchema>;
export type SearchDealRow = z.infer<typeof searchDealRowSchema>;
