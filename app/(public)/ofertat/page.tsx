import type { Metadata } from "next";
import { Suspense } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Container, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { DealGrid, DealGridSkeleton } from "@/components/deals/deal-list";
import { CategoryChips } from "@/components/search/category-chips";
import { LiveSearchBox } from "@/components/search/live-search-box";
import { SearchBar } from "@/components/search/search-bar";
import { getActiveDeals, getCategories } from "@/lib/data/catalog";
import { parseDiscoveryParams, routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

export const metadata: Metadata = {
  title: sq.deals.title,
  description: sq.deals.lead,
};

/**
 * FR-2 list view. The static shell renders immediately; filtered results stream in. The search
 * box sits outside the results boundary, so typing never loses focus while results update.
 */
export default function DealsPage({ searchParams }: PageProps<"/ofertat">) {
  return (
    <Container className="space-y-6 py-8">
      <PageHeader title={sq.deals.title} lead={sq.deals.lead} />
      <Suspense fallback={<SearchBar action={routes.deals} className="max-w-2xl" />}>
        <LiveSearchBox className="max-w-2xl" />
      </Suspense>
      <Suspense fallback={<DiscoverySkeleton />}>
        <DealsResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function DealsResults({ searchParams }: Pick<PageProps<"/ofertat">, "searchParams">) {
  const { q, kategoria } = parseDiscoveryParams(await searchParams);
  const [categories, deals] = await Promise.all([
    getCategories(),
    getActiveDeals({ query: q, categorySlug: kategoria }),
  ]);
  const filtered = Boolean(q || kategoria);

  return (
    <div className="space-y-6">
      <CategoryChips
        categories={categories}
        activeSlug={kategoria}
        pathname={routes.deals}
        query={q}
      />
      <p aria-live="polite" className="text-sm text-zinc-600">
        {q ? `${sq.deals.resultsFor(q)} · ` : ""}
        {sq.deals.count(deals.length)}
      </p>
      {deals.length > 0 ? (
        <DealGrid deals={deals} />
      ) : (
        <EmptyState
          title={sq.deals.emptyTitle}
          text={sq.deals.emptyText}
          action={
            filtered ? (
              <ButtonLink href={routes.deals} variant="secondary">
                {sq.deals.clearFilters}
              </ButtonLink>
            ) : null
          }
        />
      )}
    </div>
  );
}

function DiscoverySkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-11 w-24 rounded-full" />
        ))}
      </div>
      <DealGridSkeleton />
    </div>
  );
}
