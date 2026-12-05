import type { Metadata } from "next";
import { Suspense } from "react";

import { Container, PageHeader, Skeleton } from "@/components/ui/layout";
import { MapExplorer } from "@/components/map/map-explorer";
import { CategoryChips } from "@/components/search/category-chips";
import { LiveSearchBox } from "@/components/search/live-search-box";
import { NearbyToggle } from "@/components/search/nearby-toggle";
import { SearchBar } from "@/components/search/search-bar";
import { getCategories, getMapBusinesses } from "@/lib/data/catalog";
import { getTileConfig } from "@/lib/map/tiles";
import { parseDiscoveryParams, routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

export const metadata: Metadata = {
  title: sq.map.title,
  description: sq.map.lead,
};

export default function MapPage({ searchParams }: PageProps<"/harta">) {
  return (
    <Container className="space-y-5 py-6">
      <PageHeader title={sq.map.title} lead={sq.map.lead} />
      <Suspense fallback={<SearchBar action={routes.map} className="max-w-2xl" />}>
        <LiveSearchBox className="max-w-2xl" />
      </Suspense>
      <Suspense fallback={<MapSkeleton />}>
        <MapContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function MapContent({ searchParams }: Pick<PageProps<"/harta">, "searchParams">) {
  const { q, kategoria, afer } = parseDiscoveryParams(await searchParams);
  const [categories, businesses] = await Promise.all([
    getCategories(),
    getMapBusinesses({ query: q, categorySlug: kategoria }),
  ]);
  return (
    <div className="space-y-4">
      <CategoryChips
        categories={categories}
        activeSlug={kategoria}
        pathname={routes.map}
        query={q}
        nearby={afer}
      />
      <NearbyToggle pathname={routes.map} query={q} kategoria={kategoria} active={afer} />
      <MapExplorer businesses={businesses} tiles={getTileConfig()} nearby={afer} />
    </div>
  );
}

function MapSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-11 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-[55vh] min-h-80 rounded-card lg:h-[70vh]" />
    </div>
  );
}
