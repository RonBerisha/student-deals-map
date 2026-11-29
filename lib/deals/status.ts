import type { Deal, ExpiryState, VerificationState } from "@/types/domain";
import { daysBetween, toLocalIsoDate } from "@/lib/utils/dates";

/** D-09: an offer verified within this many days shows the green "Verifikuar" badge. */
export const VERIFIED_FRESH_DAYS = 60;

/** D-09: an offer expiring within this many days is flagged "expires soon". */
export const EXPIRES_SOON_DAYS = 7;

/**
 * Public visibility by date (FR-9), mirroring `public.deal_is_public()` in SQL:
 * not yet started or already expired offers are never shown. Dates are inclusive.
 */
export function isDealActiveOn(deal: Pick<Deal, "startsAt" | "expiresAt">, today: string): boolean {
  if (deal.startsAt !== null && daysBetween(today, deal.startsAt) > 0) return false;
  if (deal.expiresAt !== null && daysBetween(today, deal.expiresAt) < 0) return false;
  return true;
}

export function getVerificationState(lastVerifiedAt: string, today: string): VerificationState {
  const verifiedDay = toLocalIsoDate(new Date(lastVerifiedAt));
  return daysBetween(verifiedDay, today) <= VERIFIED_FRESH_DAYS ? "recent" : "stale";
}

/** Assumes the deal is active on `today`. */
export function getExpiryState(expiresAt: string | null, today: string): ExpiryState {
  if (expiresAt === null) return "none";
  return daysBetween(today, expiresAt) <= EXPIRES_SOON_DAYS ? "soon" : "active";
}
