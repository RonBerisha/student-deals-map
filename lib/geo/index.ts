/** Centre of Prishtinë used for the initial map view (FR-1). */
export const PRISHTINA_CENTER = { latitude: 42.6629, longitude: 21.1655 } as const;

/** Bounding area for listings (docs/database.md §3.2), validated in the app, not in SQL. */
export const PRISHTINA_BOUNDS = {
  minLatitude: 42.55,
  maxLatitude: 42.75,
  minLongitude: 21.0,
  maxLongitude: 21.35,
} as const;

export function isWithinPrishtina(latitude: number, longitude: number): boolean {
  return (
    latitude >= PRISHTINA_BOUNDS.minLatitude &&
    latitude <= PRISHTINA_BOUNDS.maxLatitude &&
    longitude >= PRISHTINA_BOUNDS.minLongitude &&
    longitude <= PRISHTINA_BOUNDS.maxLongitude
  );
}

/** FR-10: one-tap directions without an API key. */
export function googleMapsDirectionsUrl(latitude: number, longitude: number): string {
  const destination = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export type GeoPoint = { readonly latitude: number; readonly longitude: number };

const EARTH_RADIUS_METERS = 6_371_008.8;

/** Great-circle (haversine) distance in metres; accurate to well under 1 % at city scale. */
export function distanceMeters(from: GeoPoint, to: GeoPoint): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLatitude = toRadians(to.latitude - from.latitude);
  const dLongitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLatitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLongitude / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * FR-5: items with their distance from `origin`, nearest first. The sort is stable, so items at
 * the same place (several offers of one business) keep their incoming order.
 */
export function sortByDistance<T>(
  items: readonly T[],
  origin: GeoPoint,
  pointOf: (item: T) => GeoPoint,
): Array<{ readonly item: T; readonly distance: number }> {
  return items
    .map((item) => ({ item, distance: distanceMeters(origin, pointOf(item)) }))
    .sort((a, b) => a.distance - b.distance);
}
