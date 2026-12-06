import type { Metadata } from "next";
import { Suspense } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Container, EmptyState, PageHeader, Skeleton } from "@/components/ui/layout";
import { DealGrid, DealGridSkeleton } from "@/components/deals/deal-list";
import { NearbyDealGrid } from "@/components/deals/nearby-deal-grid";
import { CategoryChips } from "@/components/search/category-chips";
import { LiveSearchBox } from "@/components/search/live-search-box";
import { NearbyToggle } from "@/components/search/nearby-toggle";
import { SearchBar } from "@/components/search/search-bar";
import { getActiveDealsPage, getAllActiveDeals, getCategories } from "@/lib/data/catalog";
import { MAX_PAGE, discoveryHref, parseDiscoveryParams, routes } from "@/lib/routes";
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
  const { q, kategoria, afer, faqe } = parseDiscoveryParams(await searchParams);
  const filters = { query: q, categorySlug: kategoria };
  const [categories, { deals, hasMore }] = await Promise.all([
    getCategories(),
    // Nearby mode sorts in the browser, so it needs every match (ADR-025).
    afer
      ? getAllActiveDeals(filters).then((all) => ({ deals: all, hasMore: false }))
      : getActiveDealsPage(filters, faqe),
  ]);
  const filtered = Boolean(q || kategoria || afer);

  return (
    <div className="space-y-6">
      <CategoryChips
        categories={categories}
        activeSlug={kategoria}
        pathname={routes.deals}
        query={q}
        nearby={afer}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-zinc-600">
          {q ? `${sq.deals.resultsFor(q)} · ` : ""}
          {hasMore ? sq.deals.countMore(deals.length) : sq.deals.count(deals.length)}
        </p>
        <NearbyToggle pathname={routes.deals} query={q} kategoria={kategoria} active={afer} />
      </div>
      {deals.length > 0 ? (
        afer ? (
          <NearbyDealGrid deals={deals} />
        ) : (
          <>
            <DealGrid deals={deals} />
            {hasMore && faqe < MAX_PAGE ? (
              <div className="flex justify-center">
                {/* A plain link (works without JavaScript); the next page's rows are appended. */}
                <ButtonLink
                  href={discoveryHref(routes.deals, { q, kategoria, faqe: faqe + 1 })}
                  variant="secondary"
                  scroll={false}
                >
                  {sq.deals.showMore}
                </ButtonLink>
              </div>
            ) : null}
          </>
        )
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
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
      <DealGridSkeleton />
    </div>
  );
}
