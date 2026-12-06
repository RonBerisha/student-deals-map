"use client";

import { useEffect, useSyncExternalStore } from "react";

import { PRISHTINA_CENTER, type GeoPoint } from "@/lib/geo";
import {
  getLocationSnapshot,
  getServerLocationSnapshot,
  resumeLocationIfGranted,
  subscribeLocation,
  type LocationState,
} from "@/lib/geo/location";

export type NearbyOrigin = {
  readonly point: GeoPoint;
  /** "you": the visitor's position; "centre": Prishtinë-centre fallback (FR-5). */
  readonly source: "you" | "centre";
};

/**
 * Nearby mode (ADR-025): the point to measure distances from, or null while the position is not
 * known yet. Denied or unavailable location falls back to the Prishtinë centre.
 */
export function useNearbyOrigin(enabled: boolean): {
  readonly location: LocationState;
  readonly origin: NearbyOrigin | null;
} {
  const location = useSyncExternalStore(
    subscribeLocation,
    getLocationSnapshot,
    getServerLocationSnapshot,
  );

  useEffect(() => {
    if (enabled) void resumeLocationIfGranted();
  }, [enabled]);

  if (!enabled) return { location, origin: null };
  switch (location.status) {
    case "ready":
      return { location, origin: { point: location.point, source: "you" } };
    case "denied":
    case "unavailable":
      return { location, origin: { point: PRISHTINA_CENTER, source: "centre" } };
    default:
      return { location, origin: null };
  }
}
