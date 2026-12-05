"use client";

import { useMemo } from "react";

import type { DealView } from "@/types/domain";
import { DealGrid } from "@/components/deals/deal-list";
import { NearbyStatus } from "@/components/search/nearby-status";
import { useNearbyOrigin } from "@/hooks/use-nearby-origin";
import { sortByDistance } from "@/lib/geo";
import { formatDistance } from "@/lib/i18n/format";
import { sq } from "@/lib/i18n/sq";

/**
 * FR-5 list in nearby mode (ADR-025): the server sends every matching public offer; this browser
 * sorts them by distance. Until the position is known the server order is shown unchanged.
 */
export function NearbyDealGrid({ deals }: { readonly deals: readonly DealView[] }) {
  const { location, origin } = useNearbyOrigin(true);
  const point = origin?.point;
  const source = origin?.source;

  const { ordered, labels } = useMemo(() => {
    if (!point) return { ordered: deals, labels: undefined };
    const sorted = sortByDistance(deals, point, (deal) => deal.business);
    const label = source === "you" ? sq.nearby.distanceFromYou : sq.nearby.distanceFromCentre;
    return {
      ordered: sorted.map(({ item }) => item),
      labels: new Map(
        sorted.map(({ item, distance }) => [item.id, label(formatDistance(distance))]),
      ),
    };
  }, [deals, point, source]);

  return (
    <div className="space-y-4">
      <NearbyStatus location={location} />
      <DealGrid deals={ordered} distanceLabels={labels} />
    </div>
  );
}
