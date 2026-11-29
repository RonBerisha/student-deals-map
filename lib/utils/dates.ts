/**
 * Calendar-date helpers. Kosovo uses the Europe/Belgrade IANA zone; "today" for expiry and
 * verification is always evaluated there, never in the server's or browser's zone (FR-9).
 */

export const APP_TIME_ZONE = "Europe/Belgrade";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` for the given instant in Europe/Belgrade. */
export function toLocalIsoDate(instant: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** Whole days from `from` to `to` (both `YYYY-MM-DD`); negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((isoDateToUtcMs(to) - isoDateToUtcMs(from)) / 86_400_000);
}

/** `YYYY-MM-DD` shifted by `days` (may be negative). */
export function addDays(date: string, days: number): string {
  return new Date(isoDateToUtcMs(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return (
    date.getUTCFullYear() === Number(y) &&
    date.getUTCMonth() === Number(m) - 1 &&
    date.getUTCDate() === Number(d)
  );
}

function isoDateToUtcMs(value: string): number {
  if (!isIsoDate(value)) {
    throw new RangeError(`Expected a YYYY-MM-DD date, got "${value}"`);
  }
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}
