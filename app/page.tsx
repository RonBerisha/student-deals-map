import { sq } from "@/lib/i18n/sq";

/** Milestone 2 placeholder. Replaced by the real home page in Milestone 3. */
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-24 sm:px-10">
      <div className="flex items-center gap-3 text-sm text-zinc-500">
        <span className="font-medium tracking-wide uppercase">{sq.home.eyebrow}</span>
        <span aria-hidden="true" className="h-px w-6 bg-zinc-300" />
        <span>{sq.home.status}</span>
      </div>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
        {sq.home.title}
      </h1>
      <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600">{sq.home.lead}</p>
    </main>
  );
}
