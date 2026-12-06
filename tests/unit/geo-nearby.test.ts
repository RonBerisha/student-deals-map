import { afterEach, describe, expect, it, vi } from "vitest";

import { PRISHTINA_CENTER, distanceMeters, sortByDistance } from "@/lib/geo";
import {
  getLocationSnapshot,
  getServerLocationSnapshot,
  requestLocation,
  resetLocationForTests,
  resumeLocationIfGranted,
} from "@/lib/geo/location";
import { formatDistance } from "@/lib/i18n/format";

const NBSP = " ";

describe("distanceMeters", () => {
  it("is zero for the same point and symmetric", () => {
    expect(distanceMeters(PRISHTINA_CENTER, PRISHTINA_CENTER)).toBe(0);
    const a = { latitude: 42.6629, longitude: 21.1655 };
    const b = { latitude: 42.6486, longitude: 21.1668 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 6);
  });

  it("matches known distances within 0.5 %", () => {
    // One degree of latitude ≈ 111.2 km.
    const north = {
      latitude: PRISHTINA_CENTER.latitude + 1,
      longitude: PRISHTINA_CENTER.longitude,
    };
    expect(distanceMeters(PRISHTINA_CENTER, north)).toBeGreaterThan(110_650);
    expect(distanceMeters(PRISHTINA_CENTER, north)).toBeLessThan(111_750);
    // Prishtinë centre → Prizren centre ≈ 57 km as the crow flies.
    const prizren = { latitude: 42.2139, longitude: 20.7397 };
    expect(distanceMeters(PRISHTINA_CENTER, prizren) / 1000).toBeGreaterThan(56);
    expect(distanceMeters(PRISHTINA_CENTER, prizren) / 1000).toBeLessThan(63);
  });
});

describe("sortByDistance", () => {
  const origin = { latitude: 42.66, longitude: 21.16 };
  const items = [
    { id: "far", latitude: 42.7, longitude: 21.2 },
    { id: "near-1", latitude: 42.661, longitude: 21.16 },
    { id: "mid", latitude: 42.67, longitude: 21.17 },
    { id: "near-2", latitude: 42.661, longitude: 21.16 },
  ];

  it("orders nearest first and keeps ties in their incoming order", () => {
    const sorted = sortByDistance(items, origin, (item) => item);
    expect(sorted.map(({ item }) => item.id)).toEqual(["near-1", "near-2", "mid", "far"]);
    expect(sorted[0]?.distance).toBeCloseTo(111, 0);
  });

  it("does not mutate its input", () => {
    const copy = [...items];
    sortByDistance(items, origin, (item) => item);
    expect(items).toEqual(copy);
  });
});

describe("formatDistance", () => {
  it.each([
    [0, `10${NBSP}m`],
    [4, `10${NBSP}m`],
    [347, `350${NBSP}m`],
    [994, `990${NBSP}m`],
    [996, `1,0${NBSP}km`],
    [1234, `1,2${NBSP}km`],
    [9949, `9,9${NBSP}km`],
    [9951, `10${NBSP}km`],
    [12_600, `13${NBSP}km`],
    [1_250_000, `1${NBSP}250${NBSP}km`],
  ])("%d m → %s", (meters, expected) => {
    expect(formatDistance(meters)).toBe(expected);
  });
});

describe("location store (ADR-025)", () => {
  afterEach(() => {
    resetLocationForTests();
    vi.unstubAllGlobals();
  });

  function stubGeolocation(
    getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback) => void,
    permission?: PermissionState,
  ) {
    vi.stubGlobal("navigator", {
      geolocation: { getCurrentPosition: vi.fn(getCurrentPosition) },
      permissions: permission ? { query: vi.fn(async () => ({ state: permission })) } : undefined,
    });
    return navigator.geolocation.getCurrentPosition as ReturnType<typeof vi.fn>;
  }

  const positionError = (code: number) =>
    ({
      code,
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    }) as GeolocationPositionError;

  it("starts idle, on the server too", () => {
    expect(getLocationSnapshot()).toEqual({ status: "idle" });
    expect(getServerLocationSnapshot()).toEqual({ status: "idle" });
  });

  it("stores the position in memory when allowed", () => {
    stubGeolocation((ok) =>
      ok({ coords: { latitude: 42.65, longitude: 21.15 } } as GeolocationPosition),
    );
    requestLocation();
    expect(getLocationSnapshot()).toEqual({
      status: "ready",
      point: { latitude: 42.65, longitude: 21.15 },
    });
  });

  it("reports denied and unavailable separately", () => {
    stubGeolocation((_, fail) => fail(positionError(1)));
    requestLocation();
    expect(getLocationSnapshot()).toEqual({ status: "denied" });

    resetLocationForTests();
    stubGeolocation((_, fail) => fail(positionError(3)));
    requestLocation();
    expect(getLocationSnapshot()).toEqual({ status: "unavailable" });
  });

  it("is unavailable without the Geolocation API", () => {
    vi.stubGlobal("navigator", {});
    requestLocation();
    expect(getLocationSnapshot()).toEqual({ status: "unavailable" });
  });

  it("shows locating and does not ask twice at once", () => {
    const spy = stubGeolocation(() => {});
    requestLocation();
    requestLocation();
    expect(getLocationSnapshot()).toEqual({ status: "locating" });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("resumes without a prompt only when permission is already granted", async () => {
    const prompted = stubGeolocation(() => {}, "prompt");
    await resumeLocationIfGranted();
    expect(prompted).not.toHaveBeenCalled();
    expect(getLocationSnapshot()).toEqual({ status: "idle" });

    const granted = stubGeolocation(
      (ok) => ok({ coords: { latitude: 42.6, longitude: 21.1 } } as GeolocationPosition),
      "granted",
    );
    await resumeLocationIfGranted();
    expect(granted).toHaveBeenCalledTimes(1);
    expect(getLocationSnapshot().status).toBe("ready");
  });
});
