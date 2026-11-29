"use client";

import dynamic from "next/dynamic";

import type { DealsMapProps } from "@/components/map/deals-map";
import { sq } from "@/lib/i18n/sq";

function MapLoading() {
  return (
    <div
      role="status"
      className="flex h-full w-full items-center justify-center bg-zinc-100 text-sm text-zinc-600"
    >
      {sq.map.loading}
    </div>
  );
}

/** Leaflet needs `window`: load it only in the browser, in its own chunk (NFR Performance). */
const DealsMap = dynamic(() => import("@/components/map/deals-map"), {
  ssr: false,
  loading: MapLoading,
});

export type MapLoaderProps = Omit<DealsMapProps, "tiles"> & {
  readonly tiles: DealsMapProps["tiles"] | null;
};

/** Without a configured tile provider the map degrades to a notice; the list keeps working. */
export function MapLoader({ tiles, ...props }: MapLoaderProps) {
  if (!tiles) {
    return (
      <div
        role="status"
        className="flex h-full w-full items-center justify-center bg-zinc-50 p-6 text-center text-sm text-zinc-600"
      >
        {sq.map.unavailable}
      </div>
    );
  }
  return (
    <div className="isolate h-full w-full">
      <DealsMap tiles={tiles} {...props} />
    </div>
  );
}
