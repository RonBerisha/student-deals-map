"use client";

import Link from "next/link";
import { LocateFixed } from "lucide-react";

import { requestLocation } from "@/lib/geo/location";
import { discoveryHref } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

type NearbyToggleProps = {
  /** Page the toggle applies to (`/ofertat` or `/harta`); search and category are kept. */
  readonly pathname: string;
  readonly query?: string | undefined;
  readonly kategoria?: string | undefined;
  readonly active: boolean;
};

/**
 * FR-5 "Afër meje": a link to `?afer=1` (or back), so the mode lives in the URL. Turning it on
 * asks for the position in the same click, the only place the browser prompt may come from.
 */
export function NearbyToggle({ pathname, query, kategoria, active }: NearbyToggleProps) {
  return (
    <Link
      href={discoveryHref(pathname, { q: query, kategoria, afer: !active })}
      scroll={false}
      aria-current={active ? "true" : undefined}
      onClick={() => {
        if (!active) requestLocation();
      }}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150",
        active
          ? "border-zinc-900 bg-zinc-900 text-white"
          : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50",
      )}
    >
      <LocateFixed aria-hidden="true" className="size-4" />
      {sq.nearby.toggle}
    </Link>
  );
}
