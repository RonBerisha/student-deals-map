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
