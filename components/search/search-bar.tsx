import { Search } from "lucide-react";

import { routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

type SearchBarProps = {
  readonly defaultQuery?: string | undefined;
  /** Keeps the active category when searching. */
  readonly categorySlug?: string | undefined;
  /** Results page the form submits to (default `/ofertat`). */
  readonly action?: string;
  readonly className?: string;
};

/**
 * FR-3 search box as a plain GET form (works without JavaScript): the home page entry point and
 * the server-rendered fallback of `LiveSearchBox`, which adds search-as-you-type on results pages.
 */
export function SearchBar({
  defaultQuery,
  categorySlug,
  action = routes.deals,
  className,
}: SearchBarProps) {
  return (
    <form role="search" action={action} method="get" className={cn("flex gap-2", className)}>
      <label htmlFor="search-q" className="sr-only">
        {sq.search.label}
      </label>
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-500"
        />
        <input
          id="search-q"
          name="q"
          type="search"
          defaultValue={defaultQuery}
          placeholder={sq.search.placeholder}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          className="block min-h-11 w-full rounded-control border border-zinc-300 bg-white pr-3 pl-9 text-base text-zinc-900 placeholder:text-zinc-500"
        />
      </div>
      {categorySlug ? <input type="hidden" name="kategoria" value={categorySlug} /> : null}
      <button
        type="submit"
        className="inline-flex min-h-11 shrink-0 items-center rounded-control bg-zinc-900 px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-zinc-700"
      >
        {sq.search.submit}
      </button>
    </form>
  );
}
