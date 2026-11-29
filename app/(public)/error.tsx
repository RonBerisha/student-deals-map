"use client";

import { Button } from "@/components/ui/button";
import { sq } from "@/lib/i18n/sq";

/** Error boundary for public pages. Error details are never shown to visitors. */
export default function PublicError({
  reset,
}: {
  readonly error: Error;
  readonly reset: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">{sq.error.title}</h1>
      <p className="mt-3 text-base text-zinc-600">{sq.error.text}</p>
      <Button onClick={reset} className="mt-8 self-start">
        {sq.error.retry}
      </Button>
    </div>
  );
}
