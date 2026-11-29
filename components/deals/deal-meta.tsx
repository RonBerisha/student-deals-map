import { BadgeCheck, CalendarDays, IdCard } from "lucide-react";

import type { DealView, DiscountType, ExpiryState, VerificationState } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDiscount } from "@/lib/i18n/format";
import { sq } from "@/lib/i18n/sq";

type DiscountBadgeProps = { readonly type: DiscountType; readonly value: number | null };

export function DiscountBadge({ type, value }: DiscountBadgeProps) {
  const label = formatDiscount(type, value);
  return (
    <span
      className="inline-flex min-w-14 shrink-0 items-center justify-center rounded-control bg-zinc-900 px-2.5 py-1.5 text-base font-semibold text-white tabular-nums"
      aria-label={sq.deal.discountLabel(label)}
    >
      {label}
    </span>
  );
}

type VerifiedBadgeProps = { readonly state: VerificationState; readonly lastVerifiedAt: string };

/** FR-8: green badge only when recently verified; otherwise neutral text, never green. */
export function VerifiedBadge({ state, lastVerifiedAt }: VerifiedBadgeProps) {
  const date = formatDate(lastVerifiedAt);
  if (state === "recent") {
    return (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-600">
        <Badge tone="verified" icon={<BadgeCheck aria-hidden="true" className="size-3.5" />}>
          {sq.deal.verified}
        </Badge>
        <span>{date}</span>
      </span>
    );
  }
  return <span className="text-xs text-zinc-600">{sq.deal.staleVerifiedOn(date)}</span>;
}

type ExpiryLabelProps = { readonly state: ExpiryState; readonly expiresAt: string | null };

/** FR-7: expiry date, "no expiry", or an "expires soon" warning (≤ 7 days). */
export function ExpiryLabel({ state, expiresAt }: ExpiryLabelProps) {
  const icon = <CalendarDays aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />;
  if (state === "none" || expiresAt === null) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-zinc-600">
        {icon}
        {sq.deal.noExpiry}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-sm text-zinc-600">
      {icon}
      {state === "soon" ? <Badge tone="warning">{sq.deal.expiresSoon}</Badge> : null}
      <span>{sq.deal.expiresOn(formatDate(expiresAt))}</span>
    </span>
  );
}

export function StudentIdNote({ deal }: { readonly deal: Pick<DealView, "requiresStudentId"> }) {
  if (!deal.requiresStudentId) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-zinc-600">
      <IdCard aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      {sq.deal.requiresStudentId}
    </span>
  );
}
