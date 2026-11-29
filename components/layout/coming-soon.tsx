import { sq } from "@/lib/i18n/sq";

/** Production placeholder until real, verified data exists (ADR-017). */
export function ComingSoon() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16">
      <p className="flex items-center gap-2 text-sm text-zinc-600">
        <span>{sq.comingSoon.eyebrow}</span>
        <span aria-hidden="true">·</span>
        <span className="rounded-md border border-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-700">
          {sq.comingSoon.status}
        </span>
      </p>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
        {sq.comingSoon.title}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-zinc-600">{sq.comingSoon.lead}</p>
    </main>
  );
}
