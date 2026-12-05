import type { DiscountType } from "@/types/domain";
import { toLocalIsoDate } from "@/lib/utils/dates";
import { sq } from "@/lib/i18n/sq";

/*
 * Albanian formatting without relying on the runtime's `sq` locale data: browsers ship different
 * ICU data (some fall back to English), which would make server and client output differ and
 * break hydration. Output matches Intl's `sq` locale where it exists ("15 dhjetor 2026", "4,50 €").
 */

const NBSP = " ";

/** `YYYY-MM-DD` or an ISO timestamp → "15 dhjetor 2026" (calendar day in Europe/Belgrade). */
export function formatDate(value: string): string {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : toLocalIsoDate(new Date(value));
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  return `${day} ${sq.months[month - 1]} ${year}`;
}

/** Albanian number: comma decimals, non-breaking-space thousands ("1 250,50"). */
export function formatNumber(value: number, fractionDigits: number): string {
  const [integer = "0", fraction] = Math.abs(value).toFixed(fractionDigits).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${value < 0 ? "-" : ""}${grouped}${fraction ? `,${fraction}` : ""}`;
}

/** Whole amounts without decimals ("2 €"), otherwise two decimals ("4,50 €"). */
export function formatEuro(amount: number): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `${formatNumber(amount, digits)}${NBSP}€`;
}

/**
 * FR-5 distance label: "350 m" (10 m steps) below 1 km, "1,2 km" below 10 km, "12 km" beyond.
 * Rounding happens first, so 996 m reads "1,0 km", not "1 000 m".
 */
export function formatDistance(meters: number): string {
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  if (rounded < 1000) return `${rounded}${NBSP}m`;
  const kilometres = meters / 1000;
  return kilometres < 9.95
    ? `${formatNumber(kilometres, 1)}${NBSP}km`
    : `${formatNumber(Math.round(kilometres), 0)}${NBSP}km`;
}

/** Short badge text for a discount, e.g. "-20%", "-2 €", "4,50 €", "Falas". */
export function formatDiscount(type: DiscountType, value: number | null): string {
  switch (type) {
    case "percentage":
      return value === null
        ? sq.discount.other
        : `-${formatNumber(value, Number.isInteger(value) ? 0 : 1)}%`;
    case "fixed_amount":
      return value === null ? sq.discount.other : `-${formatEuro(value)}`;
    case "special_price":
      return value === null ? sq.discount.other : formatEuro(value);
    case "free_item":
      return sq.discount.free;
    case "other":
      return sq.discount.other;
  }
}

/** Instagram profile URL from a validated handle. */
export function instagramUrl(handle: string): string {
  return `https://www.instagram.com/${encodeURIComponent(handle)}/`;
}

/** `tel:` link: keeps a leading + and digits only. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/(?!^\+)[^\d]/g, "")}`;
}
