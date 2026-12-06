"use client";

// Leaflet 1.x always assigns `window.L`; the markercluster plugin (UMD) extends that global, so
// it must be imported after `leaflet`. Only the layout CSS is used: cluster icons are our own.
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";

import {
  createElementObject,
  createLayerComponent,
  extendContext,
  type LayerProps,
} from "@react-leaflet/core";
import type { ReactNode } from "react";

import { clusterHtml, clusterSize } from "@/components/map/marker-style";
import { sq } from "@/lib/i18n/sq";

type MarkerClusterGroupProps = LayerProps & {
  readonly children?: ReactNode;
  /** `prefers-reduced-motion`: zoom and spiderfy without animation. */
  readonly animate: boolean;
};

function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const count = cluster.getChildCount();
  const size = clusterSize(count);
  return L.divIcon({
    className: "deal-marker",
    html: clusterHtml(count, sq.map.clusterLabel(count)),
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/**
 * FR-1 marker clustering (leaflet.markercluster) as a react-leaflet layer: `<Marker>` children
 * are added to the cluster group instead of the map. Cluster bubbles are keyboard reachable
 * (Leaflet gives them `tabindex=0` and `role="button"`); Enter or Space zooms into them.
 */
export const MarkerClusterGroup = createLayerComponent<
  L.MarkerClusterGroup,
  MarkerClusterGroupProps
>(function createMarkerClusterGroup({ animate }, context) {
  const group = L.markerClusterGroup({
    animate,
    animateAddingMarkers: false,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    maxClusterRadius: 48,
    // Separate businesses show individually from street level on.
    disableClusteringAtZoom: 17,
    iconCreateFunction: clusterIcon,
  });
  // Events of cluster bubbles reach the group with a "cluster" prefix (markercluster API).
  group.on("clusterkeypress", (event) => {
    const { originalEvent, layer } = event as L.LeafletKeyboardEvent & {
      readonly layer: L.MarkerCluster;
    };
    if (originalEvent.key === "Enter" || originalEvent.key === " ") {
      originalEvent.preventDefault();
      layer.zoomToBounds({ padding: [32, 32] });
    }
  });
  return createElementObject(group, extendContext(context, { layerContainer: group }));
});
