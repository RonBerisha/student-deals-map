import { describe, expect, it } from "vitest";

import { addDays, daysBetween, isIsoDate, toLocalIsoDate } from "@/lib/utils/dates";
import {
  EXPIRES_SOON_DAYS,
  VERIFIED_FRESH_DAYS,
  getExpiryState,
  getVerificationState,
  isDealActiveOn,
} from "@/lib/deals/status";

describe("toLocalIsoDate (Europe/Belgrade)", () => {
  it("uses the Kosovo calendar day, not UTC", () => {
    // 23:30 UTC on 14 Dec is already 15 Dec in Prishtinë (UTC+1 in winter).
    expect(toLocalIsoDate(new Date("2026-12-14T23:30:00Z"))).toBe("2026-12-15");
    // 22:30 UTC on 14 Jul is 00:30 on 15 Jul (UTC+2 in summer).
    expect(toLocalIsoDate(new Date("2026-07-14T22:30:00Z"))).toBe("2026-07-15");
    expect(toLocalIsoDate(new Date("2026-07-14T21:30:00Z"))).toBe("2026-07-14");
  });
});

describe("date arithmetic", () => {
  it("counts whole days across month, year and DST boundaries", () => {
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-12-10", "2026-12-03")).toBe(-7);
  });

  it("adds days", () => {
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("validates ISO calendar dates", () => {
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("15.12.2026")).toBe(false);
    expect(() => daysBetween("nope", "2026-01-01")).toThrow(RangeError);
  });
});

describe("isDealActiveOn (FR-9, inclusive dates)", () => {
  const today = "2026-12-15";

  it("is active without dates", () => {
    expect(isDealActiveOn({ startsAt: null, expiresAt: null }, today)).toBe(true);
  });

  it("includes the start and expiry days themselves", () => {
    expect(isDealActiveOn({ startsAt: today, expiresAt: null }, today)).toBe(true);
    expect(isDealActiveOn({ startsAt: null, expiresAt: today }, today)).toBe(true);
  });

  it("excludes offers that expired yesterday or start tomorrow", () => {
    expect(isDealActiveOn({ startsAt: null, expiresAt: "2026-12-14" }, today)).toBe(false);
    expect(isDealActiveOn({ startsAt: "2026-12-16", expiresAt: null }, today)).toBe(false);
  });
});

describe("getVerificationState (FR-8, D-09)", () => {
  const today = "2026-12-15";

  it(`is recent up to ${VERIFIED_FRESH_DAYS} days`, () => {
    expect(getVerificationState(`${addDays(today, -VERIFIED_FRESH_DAYS)}T09:00:00Z`, today)).toBe(
      "recent",
    );
    expect(getVerificationState(`${today}T09:00:00Z`, today)).toBe("recent");
  });

  it(`is stale after ${VERIFIED_FRESH_DAYS} days`, () => {
    expect(
      getVerificationState(`${addDays(today, -VERIFIED_FRESH_DAYS - 1)}T09:00:00Z`, today),
    ).toBe("stale");
  });

  it("counts the verification day in Europe/Belgrade", () => {
    // 23:30 UTC on 15 Oct is 16 Oct locally: 60 days before 15 Dec → still recent.
    expect(getVerificationState("2026-10-15T23:30:00Z", today)).toBe("recent");
  });
});

describe("getExpiryState (FR-7, D-09)", () => {
  const today = "2026-12-15";

  it("has no state without an expiry date", () => {
    expect(getExpiryState(null, today)).toBe("none");
  });

  it(`flags expiry within ${EXPIRES_SOON_DAYS} days as soon`, () => {
    expect(getExpiryState(today, today)).toBe("soon");
    expect(getExpiryState(addDays(today, EXPIRES_SOON_DAYS), today)).toBe("soon");
    expect(getExpiryState(addDays(today, EXPIRES_SOON_DAYS + 1), today)).toBe("active");
  });
});
