"use client";

import { LoaderCircle, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

import { discoveryHref, parseDiscoveryParams } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

/** Pause after the last keystroke before the URL (and the results) update. */
export const SEARCH_DEBOUNCE_MS = 300;

type LiveSearchBoxProps = {
  readonly className?: string;
};

/**
 * FR-3 search-as-you-type on a results page (`/ofertat`, `/harta`). The query lives in the URL
 * (`?q=`): typing replaces the current history entry after a short pause, so results are
 * shareable and Back leaves the page instead of replaying keystrokes. Category and nearby mode
 * are kept; the page resets to 1. Without JavaScript the plain GET form still works.
 */
export function LiveSearchBox({ className }: LiveSearchBoxProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = parseDiscoveryParams(Object.fromEntries(searchParams.entries()));
  const urlQuery = current.q ?? "";

  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The query this box last put in the URL; any other URL query came from outside.
  const lastSent = useRef(urlQuery);

  // The input is uncontrolled, so text typed before hydration survives it. When the URL changes
  // from outside (Back/Forward, a chip, "clear filters"), show its query. A response to our own
  // navigation must not overwrite what the visitor typed since.
  useEffect(() => {
    if (urlQuery === lastSent.current) return;
    lastSent.current = urlQuery;
    if (inputRef.current && inputRef.current.value.trim() !== urlQuery) {
      inputRef.current.value = urlQuery;
    }
  }, [urlQuery]);

  // Text typed before hydration fired no change event: search for it once (via the form's own
  // submit handler below). Also clears a pending debounce on unmount.
  useEffect(() => {
    const input = inputRef.current;
    if (input && input.value.trim() !== lastSent.current) input.form?.requestSubmit();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const navigate = (query: string) => {
    if (timer.current) clearTimeout(timer.current);
    const trimmed = query.trim();
    if (trimmed === urlQuery) return;
    lastSent.current = trimmed;
    const href = discoveryHref(pathname, {
      q: trimmed,
      kategoria: current.kategoria,
      afer: current.afer,
    });
    startTransition(() => router.replace(href, { scroll: false }));
  };

  const onChange = (next: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(next), SEARCH_DEBOUNCE_MS);
  };

  return (
    <form
      role="search"
      action={pathname}
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        navigate(inputRef.current?.value ?? "");
      }}
      className={cn("flex gap-2", className)}
    >
      <label htmlFor="search-q" className="sr-only">
        {sq.search.label}
      </label>
      <div className="relative min-w-0 flex-1">
        {isPending ? (
          <LoaderCircle
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-zinc-500 motion-reduce:animate-none"
          />
        ) : (
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500"
          />
        )}
        <input
          id="search-q"
          name="q"
          type="search"
          ref={inputRef}
          defaultValue={urlQuery}
          onChange={(event) => onChange(event.target.value)}
          placeholder={sq.search.placeholder}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          aria-busy={isPending}
          className="block min-h-11 w-full rounded-control border border-zinc-300 bg-white pr-3 pl-9 text-base text-zinc-900 placeholder:text-zinc-500"
        />
      </div>
      {current.kategoria ? (
        <input type="hidden" name="kategoria" value={current.kategoria} />
      ) : null}
      {current.afer ? <input type="hidden" name="afer" value="1" /> : null}
      <button
        type="submit"
        className="inline-flex min-h-11 shrink-0 items-center rounded-control bg-zinc-900 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-zinc-700"
      >
        {sq.search.submit}
      </button>
    </form>
  );
}
