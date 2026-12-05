"use client";

import { LoaderCircle, LocateFixed } from "lucide-react";

import type { LocationState } from "@/lib/geo/location";
import { requestLocation } from "@/lib/geo/location";
import { Button } from "@/components/ui/button";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

/** FR-5 state of nearby mode: ask, locating, sorted, or the Prishtinë-centre fallback. */
export function NearbyStatus({
  location,
  className,
}: {
  readonly location: LocationState;
  readonly className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-card border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700",
        className,
      )}
    >
      {location.status === "idle" ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="font-medium text-zinc-900">{sq.nearby.prompt}</p>
            <p className="text-zinc-600">{sq.nearby.privacy}</p>
          </div>
          <Button variant="secondary" onClick={requestLocation} className="shrink-0">
            <LocateFixed aria-hidden="true" className="size-4" />
            {sq.nearby.useLocation}
          </Button>
        </div>
      ) : null}
      {location.status === "locating" ? (
        <p className="flex items-center gap-2">
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin text-zinc-500 motion-reduce:animate-none"
          />
          {sq.nearby.locating}
        </p>
      ) : null}
      {location.status === "ready" ? <p>{sq.nearby.sortedFromYou}</p> : null}
      {location.status === "denied" ? <p>{sq.nearby.denied}</p> : null}
      {location.status === "unavailable" ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>{sq.nearby.unavailable}</p>
          <Button variant="secondary" onClick={requestLocation} className="shrink-0">
            {sq.nearby.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
