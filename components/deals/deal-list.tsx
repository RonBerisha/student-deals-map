import type { DealView } from "@/types/domain";
import { DealCard } from "@/components/deals/deal-card";
import { Skeleton } from "@/components/ui/layout";
import { sq } from "@/lib/i18n/sq";

type DealGridProps = {
  readonly deals: readonly DealView[];
  /** Nearby mode: distance label per deal id (FR-5). */
  readonly distanceLabels?: ReadonlyMap<string, string> | undefined;
};

export function DealGrid({ deals, distanceLabels }: DealGridProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {deals.map((deal) => (
        <li key={deal.id} className="flex">
          <DealCard
            deal={deal}
            headingLevel="h2"
            distanceLabel={distanceLabels?.get(deal.id)}
            className="w-full"
          />
        </li>
      ))}
    </ul>
  );
}

/** Loading state matching the card grid, so the layout does not shift (CLS). */
export function DealGridSkeleton({ count = 6 }: { readonly count?: number }) {
  return (
    <div
      role="status"
      aria-label={sq.a11y.loading}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-3 rounded-card border border-zinc-200 p-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
