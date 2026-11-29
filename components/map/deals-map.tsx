"use client";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";

import type { BusinessView } from "@/types/domain";
import type { TileConfig } from "@/lib/map/tiles";
import { PRISHTINA_CENTER } from "@/lib/geo";
import { sq } from "@/lib/i18n/sq";
import { markerHtml, markerSize } from "@/components/map/marker-style";

export type DealsMapProps = {
  readonly businesses: readonly BusinessView[];
  readonly tiles: TileConfig;
  readonly selectedId?: string | null;
  readonly onSelect?: (id: string) => void;
  /** Center on this business instead of Prishtinë (business page mini-map). */
  readonly focus?: { readonly latitude: number; readonly longitude: number } | null;
  readonly zoom?: number;
};

function icon(business: BusinessView, selected: boolean): L.DivIcon {
  const size = markerSize(selected);
  return L.divIcon({
    className: "deal-marker",
    html: markerHtml(business.category.icon, selected),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Pans to the selected business when it is chosen from the list. */
function PanToSelected({ target }: { readonly target: BusinessView | undefined }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.panTo([target.latitude, target.longitude], { animate: true });
  }, [map, target]);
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
}: DealsMapProps) {
  const selected = useMemo(
    () => businesses.find((b) => b.id === selectedId),
    [businesses, selectedId],
  );
  const center: [number, number] = focus
    ? [focus.latitude, focus.longitude]
    : [PRISHTINA_CENTER.latitude, PRISHTINA_CENTER.longitude];

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={false}
      className="h-full w-full"
      aria-label={sq.map.label}
    >
      <TileLayer url={tiles.url} attribution={tiles.attribution} />
      {businesses.map((business) => {
        const isSelected = business.id === selectedId;
        return (
          <Marker
            key={business.id}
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
            }}
          />
        );
      })}
      {onSelect ? <PanToSelected target={selected} /> : null}
    </MapContainer>
  );
}
