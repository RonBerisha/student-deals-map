import { Globe, MapPin, Navigation, Phone } from "lucide-react";

import type { Business, OpeningHours as OpeningHoursValue, Weekday } from "@/types/domain";
import { ExternalButtonLink } from "@/components/ui/button";
import { googleMapsDirectionsUrl } from "@/lib/geo";
import { instagramUrl, telHref } from "@/lib/i18n/format";
import { sq } from "@/lib/i18n/sq";

const WEEK: readonly Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export function OpeningHours({ hours }: { readonly hours: OpeningHoursValue }) {
  return (
    <dl className="divide-y divide-zinc-100 text-sm">
      {WEEK.map((day) => {
        const ranges = hours[day] ?? [];
        return (
          <div key={day} className="flex justify-between gap-4 py-1.5">
            <dt className="text-zinc-600">{sq.weekdays[day]}</dt>
            <dd className="text-right text-zinc-900 tabular-nums">
              {ranges.length === 0
                ? sq.business.closed
                : ranges.map(([open, close]) => `${open}–${close}`).join(", ")}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/** FR-10: directions deep link (no API key), opens the user's maps app. */
export function DirectionsButton({
  business,
  variant = "primary",
  className,
}: {
  readonly business: Pick<Business, "latitude" | "longitude">;
  readonly variant?: "primary" | "secondary";
  readonly className?: string;
}) {
  return (
    <ExternalButtonLink
      variant={variant}
      className={className}
      href={googleMapsDirectionsUrl(business.latitude, business.longitude)}
    >
      <Navigation aria-hidden="true" className="size-4" />
      {sq.business.directions}
      <span className="sr-only">{sq.a11y.externalLink}</span>
    </ExternalButtonLink>
  );
}

const contactLink = "inline-flex min-h-11 items-center gap-2 text-sm text-zinc-900 hover:underline";

export function BusinessContact({ business }: { readonly business: Business }) {
  return (
    <ul className="space-y-1">
      <li className="flex min-h-11 items-center gap-2 text-sm text-zinc-900">
        <MapPin aria-hidden="true" className="size-4 shrink-0 text-zinc-500" />
        <span>
          <span className="sr-only">{sq.business.address}: </span>
          {business.address}
          {business.neighborhood ? `, ${business.neighborhood}` : ""}, {business.city}
        </span>
      </li>
      {business.phone ? (
        <li>
          <a href={telHref(business.phone)} className={contactLink}>
            <Phone aria-hidden="true" className="size-4 shrink-0 text-zinc-500" />
            <span className="sr-only">{sq.business.phone}: </span>
            {business.phone}
          </a>
        </li>
      ) : null}
      {business.websiteUrl ? (
        <li>
          <a
            href={business.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={contactLink}
          >
            <Globe aria-hidden="true" className="size-4 shrink-0 text-zinc-500" />
            {sq.business.website}
            <span className="sr-only">{sq.a11y.externalLink}</span>
          </a>
        </li>
      ) : null}
      {business.instagramHandle ? (
        <li>
          <a
            href={instagramUrl(business.instagramHandle)}
            target="_blank"
            rel="noopener noreferrer"
            className={contactLink}
          >
            <Globe aria-hidden="true" className="size-4 shrink-0 text-zinc-500" />
            {sq.business.instagram} @{business.instagramHandle}
            <span className="sr-only">{sq.a11y.externalLink}</span>
          </a>
        </li>
      ) : null}
    </ul>
  );
}
