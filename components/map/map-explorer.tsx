"use client";

import Link from "next/link";
import { List, Map as MapIcon, MapPin, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { BusinessView } from "@/types/domain";
import type { TileConfig } from "@/lib/map/tiles";
import { CategoryIcon } from "@/components/ui/category-icon";
import { EmptyState } from "@/components/ui/layout";
import { MapLoader } from "@/components/map/map-loader";
import { NearbyStatus } from "@/components/search/nearby-status";
import { useNearbyOrigin } from "@/hooks/use-nearby-origin";
import { sortByDistance } from "@/lib/geo";
import { formatDiscount, formatDistance } from "@/lib/i18n/format";
import { businessPath } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

type MapExplorerProps = {
  readonly businesses: readonly BusinessView[];
  readonly tiles: TileConfig | null;
  /** Nearby mode (`afer=1`): the list is sorted by distance in the browser (ADR-025). */
  readonly nearby?: boolean;
};

type View = "map" | "list";

/**
 * FR-1/FR-2: map and list side by side on desktop; a "Harta / Lista" toggle on mobile.
 * The list is the accessible alternative to the map and always contains every business.
 */
export function MapExplorer({ businesses: unsorted, tiles, nearby = false }: MapExplorerProps) {
  const { location, origin } = useNearbyOrigin(nearby);
  const point = origin?.point;
  const source = origin?.source;
  const { businesses, labels } = useMemo(() => {
    if (!point) return { businesses: unsorted, labels: undefined };
    const sorted = sortByDistance(unsorted, point, (business) => business);
    const label = source === "you" ? sq.nearby.distanceFromYou : sq.nearby.distanceFromCentre;
    return {
      businesses: sorted.map(({ item }) => item),
      labels: new Map(
        sorted.map(({ item, distance }) => [item.id, label(formatDistance(distance))]),
      ),
    };
  }, [unsorted, point, source]);

  const [view, setView] = useState<View>("map");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = businesses.find((b) => b.id === selectedId) ?? null;

  const showOnMap = (id: string) => {
    setSelectedId(id);
    setView("map");
  };

  return (
    <div className="space-y-3">
      <div
        role="group"
        aria-label={sq.map.viewToggleLabel}
        className="inline-flex rounded-control border border-zinc-200 p-1 lg:hidden"
      >
        {(["map", "list"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={view === option}
            onClick={() => setView(option)}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-[4px] px-4 text-sm font-medium transition-colors duration-150",
              view === option ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100",
            )}
          >
            {option === "map" ? (
              <MapIcon aria-hidden="true" className="size-4" />
            ) : (
              <List aria-hidden="true" className="size-4" />
            )}
            {option === "map" ? sq.map.showMap : sq.map.showList}
          </button>
        ))}
      </div>

      {nearby && businesses.length > 0 ? <NearbyStatus location={location} /> : null}

      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <section
          aria-label={sq.map.listLabel}
          className={cn(
            "lg:block lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1",
            view === "list" ? "block" : "hidden",
          )}
        >
          {businesses.length === 0 ? (
            <EmptyState title={sq.map.emptyTitle} text={sq.map.emptyText} />
          ) : (
            <ul className="space-y-2">
              {businesses.map((business) => (
                <li
                  key={business.id}
                  className={cn(
                    "rounded-card border bg-white p-3 transition-colors duration-150",
                    business.id === selectedId ? "border-zinc-900" : "border-zinc-200",
                  )}
                >
                  <BusinessSummary business={business} distanceLabel={labels?.get(business.id)} />
                  <button
                    type="button"
                    onClick={() => showOnMap(business.id)}
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900"
                  >
                    <MapPin aria-hidden="true" className="size-4" />
                    {sq.map.showOnMap}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div
          className={cn(
            "relative h-[55vh] min-h-80 overflow-hidden rounded-card border border-zinc-200 lg:block lg:h-[70vh]",
            view === "map" ? "block" : "hidden",
          )}
        >
          <MapLoader
            businesses={businesses}
            tiles={tiles}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-x-3 bottom-3 z-[1000] sm:right-auto sm:w-80"
          >
            {selected ? (
              <div className="pointer-events-auto rounded-card border border-zinc-200 bg-white p-4 shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <BusinessSummary business={selected} distanceLabel={labels?.get(selected.id)} />
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label={sq.map.closePreview}
                    className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control text-zinc-600 hover:bg-zinc-100"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function BusinessSummary({
  business,
  distanceLabel,
}: {
  readonly business: BusinessView;
  readonly distanceLabel?: string | undefined;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-600">
        <CategoryIcon icon={business.category.icon} className="size-3.5" />
        {business.category.name}
        {business.neighborhood ? ` · ${business.neighborhood}` : ""}
        {distanceLabel ? (
          <span className="font-medium text-zinc-900 tabular-nums">· {distanceLabel}</span>
        ) : null}
      </p>
      <h2 className="text-sm font-semibold text-zinc-900">
        <Link href={businessPath(business.slug)} className="hover:underline">
          {business.name}
        </Link>
      </h2>
      <ul className="space-y-1">
        {business.deals.map((deal) => (
          <li key={deal.id} className="flex items-baseline gap-2 text-sm text-zinc-700">
            <span className="shrink-0 font-semibold text-zinc-900 tabular-nums">
              {formatDiscount(deal.discountType, deal.discountValue)}
            </span>
            <span className="min-w-0">{deal.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
