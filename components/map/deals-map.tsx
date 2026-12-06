"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";

import type { BusinessView } from "@/types/domain";
import type { TileConfig } from "@/lib/map/tiles";
import { PRISHTINA_CENTER, type GeoPoint } from "@/lib/geo";
import { sq } from "@/lib/i18n/sq";
import { MarkerClusterGroup } from "@/components/map/marker-cluster-group";
import { MAP_OVERLAY_ATTRIBUTE } from "@/components/map/map-overlay";
import {
  USER_LOCATION_SIZE,
  markerHtml,
  markerSize,
  userLocationHtml,
} from "@/components/map/marker-style";

export type DealsMapProps = {
  readonly businesses: readonly BusinessView[];
  readonly tiles: TileConfig;
  readonly selectedId?: string | null;
  readonly onSelect?: (id: string) => void;
  /** Center on this business instead of Prishtinë (business page mini-map). */
  readonly focus?: { readonly latitude: number; readonly longitude: number } | null;
  readonly zoom?: number;
  /** Discovery map: cluster markers and fit the view to the results. */
  readonly discovery?: boolean;
  /** Nearby mode: the visitor's position, drawn as a dot. It never leaves the browser (ADR-025). */
  readonly userLocation?: GeoPoint | null;
};

/** Businesses that frame the view around the visitor in nearby mode (list is sorted by distance). */
const NEARBY_FIT_COUNT = 5;
const FIT_MAX_ZOOM = 16;

function icon(business: BusinessView, selected: boolean): L.DivIcon {
  const size = markerSize(selected);
  return L.divIcon({
    className: "deal-marker",
    html: markerHtml(business.category.icon, selected),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const userIcon = L.divIcon({
  className: "deal-marker",
  html: userLocationHtml(),
  iconSize: [USER_LOCATION_SIZE, USER_LOCATION_SIZE],
  iconAnchor: [USER_LOCATION_SIZE / 2, USER_LOCATION_SIZE / 2],
});

/** `prefers-reduced-motion` (§9): map panning and zoom then jump instead of animating. */
function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Where to put a revealed marker: the centre of the part of the map that is on screen and not
 * under a full-width overlay at the bottom (the mobile preview sheet). Returns the latitude/longitude
 * to pan to so that the marker lands there.
 */
function unobscuredTarget(map: L.Map, position: L.LatLng): L.LatLng {
  const container = map.getContainer().getBoundingClientRect();
  const overlay = document.querySelector(`[${MAP_OVERLAY_ATTRIBUTE}]`)?.getBoundingClientRect();
  const visibleTop = Math.max(container.top, 0);
  const sheetCoversBottom =
    overlay && overlay.left <= container.left + 1 && overlay.top < container.bottom;
  const visibleBottom = Math.min(
    container.bottom,
    sheetCoversBottom ? overlay.top : container.bottom,
    window.innerHeight,
  );
  if (visibleBottom - visibleTop < 48) return position; // nothing sensible to aim for
  const wantedY = (visibleTop + visibleBottom) / 2 - container.top;
  const shift = container.height / 2 - wantedY;
  const zoom = map.getZoom();
  return map.unproject(map.project(position, zoom).add([0, shift]), zoom);
}

/** Pans to a marker, zooming its cluster open first when it is hidden inside one. */
function reveal(
  map: L.Map,
  marker: L.Marker | undefined,
  group: L.MarkerClusterGroup | null,
  animate: boolean,
): void {
  if (!marker) return;
  const pan = () => map.panTo(unobscuredTarget(map, marker.getLatLng()), { animate });
  if (group?.hasLayer(marker)) {
    group.zoomToShowLayer(marker, pan);
  } else {
    pan();
  }
}

/**
 * Keeps the view useful:
 * - results changed (search, category, nearby): fit them; in nearby mode with a known position,
 *   frame the visitor and the closest businesses;
 * - selection changed (list "Shfaq në hartë" or a marker): bring it into view, zooming a cluster
 *   open if needed;
 * - shown after being hidden (mobile list/map toggle): re-measure, then do whichever applies.
 */
function ViewController({
  businesses,
  userLocation,
  selectedId,
  fitResults,
  markers,
  cluster,
  animate,
}: {
  readonly businesses: readonly BusinessView[];
  readonly userLocation: GeoPoint | null;
  readonly selectedId: string | null | undefined;
  readonly fitResults: boolean;
  readonly markers: RefObject<Map<string, L.Marker>>;
  readonly cluster: RefObject<L.MarkerClusterGroup | null>;
  readonly animate: boolean;
}) {
  const map = useMap();
  const firstFit = useRef(true);

  const fit = useCallback(() => {
    const framed = userLocation ? businesses.slice(0, NEARBY_FIT_COUNT) : businesses;
    const points = framed.map((b) => L.latLng(b.latitude, b.longitude));
    if (userLocation) points.push(L.latLng(userLocation.latitude, userLocation.longitude));
    const options = { animate: animate && !firstFit.current };
    firstFit.current = false;
    if (points.length === 0) {
      map.setView([PRISHTINA_CENTER.latitude, PRISHTINA_CENTER.longitude], 14, options);
    } else if (points.length === 1) {
      map.setView(points[0] as L.LatLng, FIT_MAX_ZOOM, options);
    } else {
      map.fitBounds(L.latLngBounds(points), {
        ...options,
        padding: [32, 32],
        maxZoom: FIT_MAX_ZOOM,
      });
    }
  }, [map, businesses, userLocation, animate]);

  useEffect(() => {
    if (fitResults) fit();
  }, [fitResults, fit]);

  useEffect(() => {
    if (selectedId) reveal(map, markers.current.get(selectedId), cluster.current, animate);
  }, [map, selectedId, markers, cluster, animate]);

  const latest = useRef({ selectedId, fitResults });
  useEffect(() => {
    latest.current = { selectedId, fitResults };
  }, [selectedId, fitResults]);

  useEffect(() => {
    const container = map.getContainer();
    let hidden = container.clientWidth === 0;
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === 0) {
        hidden = true;
        return;
      }
      map.invalidateSize({ animate: false });
      if (!hidden) return;
      hidden = false;
      const { selectedId: id, fitResults: shouldFit } = latest.current;
      if (id) reveal(map, markers.current.get(id), cluster.current, animate);
      else if (shouldFit) fit();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, fit, markers, cluster, animate]);

  return null;
}

/** Client-only Leaflet map (FR-1). Loaded via `MapLoader`, never server-rendered. */
export default function DealsMap({
  businesses,
  tiles,
  selectedId,
  onSelect,
  focus,
  zoom = 14,
  discovery = false,
  userLocation = null,
}: DealsMapProps) {
  // Client-only component (loaded with ssr: false), so `window` exists on first render.
  const [reducedMotion] = useState(prefersReducedMotion);
  const markers = useRef(new Map<string, L.Marker>());
  const cluster = useRef<L.MarkerClusterGroup | null>(null);
  const center: [number, number] = focus
    ? [focus.latitude, focus.longitude]
    : [PRISHTINA_CENTER.latitude, PRISHTINA_CENTER.longitude];

  const markerElements = useMemo(
    () =>
      businesses.map((business) => {
        const isSelected = business.id === selectedId;
        return (
          <Marker
            key={business.id}
            ref={(marker) => {
              if (!marker) return;
              markers.current.set(business.id, marker);
              return () => {
                markers.current.delete(business.id);
              };
            }}
            position={[business.latitude, business.longitude]}
            icon={icon(business, isSelected)}
            title={business.name}
            zIndexOffset={isSelected ? 1000 : 0}
            eventHandlers={{
              add: (event) => {
                const element = event.target.getElement() as HTMLElement | undefined;
                element?.setAttribute(
                  "aria-label",
                  sq.map.markerLabel(business.name, business.deals.length),
                );
                element?.setAttribute("role", "button");
              },
              click: () => onSelect?.(business.id),
              // Leaflet's own Enter handling only opens popups (unused here): markers are
              // role="button", so Enter and Space select them like a click.
              keypress: (event) => {
                const key = event.originalEvent.key;
                if (onSelect && (key === "Enter" || key === " ")) {
                  event.originalEvent.preventDefault();
                  onSelect(business.id);
                }
              },
            }}
          />
        );
      }),
    [businesses, selectedId, onSelect],
  );

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      zoomAnimation={!reducedMotion}
      fadeAnimation={!reducedMotion}
      markerZoomAnimation={!reducedMotion}
      className="h-full w-full"
      aria-label={sq.map.label}
    >
      <TileLayer url={tiles.url} attribution={tiles.attribution} />
      {discovery ? (
        <MarkerClusterGroup ref={cluster} animate={!reducedMotion}>
          {markerElements}
        </MarkerClusterGroup>
      ) : (
        markerElements
      )}
      {userLocation ? (
        <Marker
          position={[userLocation.latitude, userLocation.longitude]}
          icon={userIcon}
          interactive={false}
          keyboard={false}
          zIndexOffset={-500}
          alt={sq.map.userLocation}
        />
      ) : null}
      {discovery || onSelect ? (
        <ViewController
          businesses={businesses}
          userLocation={userLocation}
          selectedId={selectedId}
          fitResults={discovery}
          markers={markers}
          cluster={cluster}
          animate={!reducedMotion}
        />
      ) : null}
    </MapContainer>
  );
}
