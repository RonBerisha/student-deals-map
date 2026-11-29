import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/** Max content width ~1200px with responsive gutters (§9). */
export function Container({
  className,
  children,
}: {
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

export function Skeleton({ className }: { readonly className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-control bg-zinc-100", className)}
    />
  );
}

type EmptyStateProps = {
  readonly title: string;
  readonly text?: string;
  readonly action?: ReactNode;
};

export function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-zinc-300 px-6 py-12 text-center">
      <p className="text-base font-medium text-zinc-900">{title}</p>
      {text ? <p className="mt-1 text-sm text-zinc-600">{text}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

type PageHeaderProps = {
  readonly title: string;
  readonly lead?: string;
  readonly children?: ReactNode;
};

export function PageHeader({ title, lead, children }: PageHeaderProps) {
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">{title}</h1>
      {lead ? <p className="max-w-2xl text-base text-zinc-600">{lead}</p> : null}
      {children}
    </header>
  );
}
