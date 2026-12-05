import Link from "next/link";

import type { Category } from "@/types/domain";
import { CategoryIcon } from "@/components/ui/category-icon";
import { discoveryHref } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

type CategoryChipsProps = {
  readonly categories: readonly Category[];
  readonly activeSlug?: string | undefined;
  /** Page the chips filter (`/ofertat` or `/harta`); the search query is preserved. */
  readonly pathname: string;
  readonly query?: string | undefined;
  /** Nearby mode (`afer=1`) is kept when switching category. */
  readonly nearby?: boolean | undefined;
};

const chip =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium " +
  "transition-colors duration-150";

/** FR-4 category filter as links (`?kategoria=`), so it works without JavaScript. */
export function CategoryChips({
  categories,
  activeSlug,
  pathname,
  query,
  nearby,
}: CategoryChipsProps) {
  const items = [
    { slug: undefined, name: sq.categories.all, icon: null },
    ...categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon })),
  ];
  return (
    <nav aria-label={sq.categories.filterLabel}>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {items.map((item) => {
          const active = item.slug === activeSlug;
          return (
            <li key={item.slug ?? "all"}>
              <Link
                href={discoveryHref(pathname, { q: query, kategoria: item.slug, afer: nearby })}
                aria-current={active ? "page" : undefined}
                scroll={false}
                className={cn(
                  chip,
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50",
                )}
              >
                {item.icon ? <CategoryIcon icon={item.icon} /> : null}
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
