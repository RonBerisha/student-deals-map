import type { GeoPoint } from "@/lib/geo";

/**
 * FR-5 / ADR-025: the visitor's position, held in memory in this browser tab only. It is never
 * sent to the server, written to storage or put in a URL; a reload forgets it. Client
 * navigations keep it, so switching pages in nearby mode does not ask again.
 */
export type LocationState =
  | { readonly status: "idle" }
  | { readonly status: "locating" }
  | { readonly status: "ready"; readonly point: GeoPoint }
  | { readonly status: "denied" }
  | { readonly status: "unavailable" };

const IDLE: LocationState = { status: "idle" };

const POSITION_OPTIONS: PositionOptions = {
  // City-block accuracy is enough for sorting and saves battery and time on phones.
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 5 * 60_000,
};

let state: LocationState = IDLE;
const listeners = new Set<() => void>();

function setState(next: LocationState): void {
  state = next;
  for (const listener of listeners) listener();
}

export function subscribeLocation(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLocationSnapshot(): LocationState {
  return state;
}

/** Server render and hydration: nothing is known about the visitor's position. */
export function getServerLocationSnapshot(): LocationState {
  return IDLE;
}

/** Asks the browser for the position. Call only from a user action (FR-5). */
export function requestLocation(): void {
  if (state.status === "locating") return;
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    setState({ status: "unavailable" });
    return;
  }
  setState({ status: "locating" });
  navigator.geolocation.getCurrentPosition(
    ({ coords }) =>
      setState({
        status: "ready",
        point: { latitude: coords.latitude, longitude: coords.longitude },
      }),
    (error) =>
      setState({ status: error.code === error.PERMISSION_DENIED ? "denied" : "unavailable" }),
    POSITION_OPTIONS,
  );
}

/**
 * Opening a nearby link (`?afer=1`) must not prompt on its own. If the visitor already allowed
 * location for this site, the position is fetched without a prompt; otherwise nothing happens and
 * the page offers a button.
 */
export async function resumeLocationIfGranted(): Promise<void> {
  if (state.status !== "idle" || typeof navigator === "undefined" || !navigator.permissions) {
    return;
  }
  try {
    const permission = await navigator.permissions.query({ name: "geolocation" });
    if (permission.state === "granted" && state.status === "idle") requestLocation();
  } catch {
    // Permissions API without geolocation support: keep waiting for the button.
  }
}

/** Test-only reset of the module state. */
export function resetLocationForTests(): void {
  setState(IDLE);
}
