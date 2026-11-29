"use client";

import { Flag } from "lucide-react";
import { useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, hintId } from "@/components/ui/field";
import { sq } from "@/lib/i18n/sq";

type ReportDealButtonProps = { readonly dealTitle: string };

/**
 * FR-11 report form (UI only in Milestone 3; submission, Turnstile and rate limiting arrive in
 * Milestone 6). Native <dialog> gives focus trapping, Escape to close and inert background.
 */
export function ReportDealButton({ dealTitle }: ReportDealButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const id = useId();
  const titleId = `${id}-title`;

  return (
    <>
      <Button
        variant="ghost"
        className="-mr-2 px-2 text-zinc-600"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Flag aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {sq.deal.report}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-zinc-200 p-0 shadow-xl backdrop:bg-zinc-900/40"
      >
        <form method="dialog" className="space-y-5 p-5">
          <div className="space-y-1">
            <h2 id={titleId} className="text-lg font-semibold text-zinc-900">
              {sq.report.title}
            </h2>
            <p className="text-sm text-zinc-600">{dealTitle}</p>
            <p className="text-sm text-zinc-600">{sq.report.intro}</p>
          </div>

          <fieldset className="space-y-1">
            <legend className="mb-1 text-sm font-medium text-zinc-900">
              {sq.report.reasonLegend}
            </legend>
            {Object.entries(sq.report.reasons).map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3 text-sm text-zinc-800">
                <input
                  type="radio"
                  name="reason"
                  value={value}
                  className="size-4 accent-zinc-900"
                />
                {label}
              </label>
            ))}
          </fieldset>

          <Field id={`${id}-message`} label={sq.report.message}>
            <Textarea id={`${id}-message`} name="message" rows={3} maxLength={1000} />
          </Field>
          <Field id={`${id}-email`} label={sq.report.email} hint={sq.report.emailHint}>
            <Input
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              aria-describedby={hintId(`${id}-email`)}
            />
          </Field>

          <p role="note" className="rounded-control bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
            {sq.report.previewNotice}
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" type="submit" value="cancel">
              {sq.report.cancel}
            </Button>
            <Button disabled aria-disabled="true">
              {sq.report.submitButton}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
