/**
 * App-level domain types for public (published) data.
 *
 * They mirror `docs/database.md` so Milestone 4 can replace the mock data source with typed
 * Supabase queries without touching pages or components. Dates are ISO strings:
 * `YYYY-MM-DD` for calendar dates, full ISO 8601 for timestamps.
 */

export type DiscountType = "percentage" | "fixed_amount" | "special_price" | "free_item" | "other";

export type CategoryIcon =
  | "utensils"
  | "coffee"
  | "book"
  | "dumbbell"
  | "scissors"
  | "shirt"
  | "laptop"
  | "film"
  | "printer";

export type Category = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string | null;
  readonly icon: CategoryIcon;
  readonly sortOrder: number;
};

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** `[["08:00", "22:00"]]` per day; a missing or empty day means closed. */
export type OpeningHours = Partial<Record<Weekday, ReadonlyArray<readonly [string, string]>>>;

export type Business = {
  readonly id: string;
  readonly categoryId: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string | null;
  readonly address: string;
  readonly neighborhood: string | null;
  readonly city: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly phone: string | null;
  readonly email: string | null;
  readonly websiteUrl: string | null;
  readonly instagramHandle: string | null;
  readonly openingHours: OpeningHours | null;
};

export type Deal = {
  readonly id: string;
  readonly businessId: string;
  readonly title: string;
  readonly description: string | null;
  readonly discountType: DiscountType;
  readonly discountValue: number | null;
  readonly conditions: string | null;
  readonly requiresStudentId: boolean;
  readonly scheduleNote: string | null;
  /** `YYYY-MM-DD`; null = already active. */
  readonly startsAt: string | null;
  /** `YYYY-MM-DD`, inclusive; null = no expiry. */
  readonly expiresAt: string | null;
  /** ISO timestamp; always set for published deals. */
  readonly lastVerifiedAt: string;
  readonly sortOrder: number;
};

/** Verification freshness (D-09: green badge for ≤ 60 days). */
export type VerificationState = "recent" | "stale";

/** Expiry display state (D-09: "expires soon" = ≤ 7 days). */
export type ExpiryState = "none" | "active" | "soon";

/** A deal ready for display: joined with its business and category, with derived states. */
export type DealView = Deal & {
  readonly business: Business;
  readonly category: Category;
  readonly verification: VerificationState;
  readonly expiry: ExpiryState;
};

export type BusinessView = Business & {
  readonly category: Category;
  readonly deals: readonly DealView[];
};
