import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

const control =
  "block w-full rounded-control border border-zinc-300 bg-white px-3 text-base text-zinc-900 " +
  "placeholder:text-zinc-500 disabled:cursor-not-allowed disabled:bg-zinc-50 disabled:text-zinc-500";

type FieldProps = {
  /** id of the control; the label and hint are wired to it. */
  readonly id: string;
  readonly label: string;
  readonly hint?: string | undefined;
  readonly className?: string;
  readonly children: ReactNode;
};

/** Label + control + optional hint. The control must use `id` and `aria-describedby={hintId(id)}` when a hint is set. */
export function Field({ id, label, hint, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-900">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={hintId(id)} className="text-sm text-zinc-600">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function hintId(id: string): string {
  return `${id}-hint`;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "min-h-11", className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(control, "py-2", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(control, "min-h-11", className)} {...props} />;
}

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { readonly label: string };

export function Checkbox({ id, label, className, ...props }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cn("flex min-h-11 items-start gap-3 py-2 text-sm text-zinc-800", className)}
    >
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 rounded border-zinc-400 accent-zinc-900"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
