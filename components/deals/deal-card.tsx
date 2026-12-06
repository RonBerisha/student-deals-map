import Link from "next/link";

import type { DealView } from "@/types/domain";
import { CategoryIcon } from "@/components/ui/category-icon";
import {
  DiscountBadge,
  ExpiryLabel,
  StudentIdNote,
  VerifiedBadge,
} from "@/components/deals/deal-meta";
import { ReportDealButton } from "@/components/deals/report-deal-button";
import { businessPath } from "@/lib/routes";
import { cn } from "@/lib/utils/cn";

type DealCardProps = {
  readonly deal: DealView;
  /** Hide the business header on the business's own page. */
  readonly showBusiness?: boolean;
  readonly headingLevel?: "h2" | "h3";
  /** Nearby mode (FR-5): "350 m larg" or "1,2 km nga qendra". */
  readonly distanceLabel?: string | undefined;
  readonly className?: string;
};

/** FR-7 offer display: discount, conditions, student-ID flag, schedule, expiry, verification. */
export function DealCard({
  deal,
  showBusiness = true,
  headingLevel = "h3",
  distanceLabel,
  className,
}: DealCardProps) {
  const Heading = headingLevel;
  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-card border border-zinc-200 bg-white p-4",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {showBusiness ? (
            <>
              <p className="flex items-center gap-1.5 text-sm text-zinc-600">
                <CategoryIcon icon={deal.category.icon} />
                <span>{deal.category.name}</span>
                {deal.business.neighborhood ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{deal.business.neighborhood}</span>
                  </>
                ) : null}
                {distanceLabel ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0 font-medium text-zinc-900 tabular-nums">
                      {distanceLabel}
                    </span>
                  </>
                ) : null}
              </p>
              <Heading className="text-base font-semibold text-zinc-900">
                <Link href={businessPath(deal.business.slug)} className="hover:underline">
                  {deal.business.name}
                </Link>
              </Heading>
              <p className="text-sm text-zinc-800">{deal.title}</p>
            </>
          ) : (
            <Heading className="text-base font-semibold text-zinc-900">{deal.title}</Heading>
          )}
        </div>
        <DiscountBadge type={deal.discountType} value={deal.discountValue} />
      </div>

      {deal.conditions || deal.scheduleNote ? (
        <div className="space-y-1 text-sm text-zinc-700">
          {deal.conditions ? <p>{deal.conditions}</p> : null}
          {deal.scheduleNote ? <p>{deal.scheduleNote}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <StudentIdNote deal={deal} />
        <ExpiryLabel state={deal.expiry} expiresAt={deal.expiresAt} />
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
        <VerifiedBadge state={deal.verification} lastVerifiedAt={deal.lastVerifiedAt} />
        <ReportDealButton dealTitle={deal.title} />
      </div>
    </article>
  );
}
