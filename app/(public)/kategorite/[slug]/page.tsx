import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container, EmptyState, PageHeader } from "@/components/ui/layout";
import { DealGrid } from "@/components/deals/deal-list";
import { CategoryChips } from "@/components/search/category-chips";
import { getActiveDeals, getCategories, getCategory, getCategorySlugs } from "@/lib/data/catalog";
import { routes } from "@/lib/routes";
import { isDemoDataAllowed } from "@/lib/env";
import { sq } from "@/lib/i18n/sq";

/** Placeholder keeps the build valid when there is no data (Cache Components needs ≥ 1 param). */
const NO_CATEGORY = "nuk-ka";

/** Allowed to block so unknown slugs return a real HTTP 404 (see bizneset/[slug]/page.tsx). */
export const instant = false;

export async function generateStaticParams() {
  const slugs = await getCategorySlugs();
  return (slugs.length > 0 ? slugs : [NO_CATEGORY]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/kategorite/[slug]">): Promise<Metadata> {
  // Production shows only "coming soon" (ADR-017): nothing on the page depends on the URL there,
  // so metadata must not either, or Next.js fails the build (blocking-prerender-metadata-runtime).
  if (!isDemoDataAllowed(process.env)) return {};
  const category = await getCategory((await params).slug);
  if (!category) return { title: sq.notFound.title };
  return { title: category.name, description: sq.category.lead(category.name) };
}

export default async function CategoryPage({ params }: PageProps<"/kategorite/[slug]">) {
  const { slug } = await params;
  const [category, categories, deals] = await Promise.all([
    getCategory(slug),
    getCategories(),
    getActiveDeals({ categorySlug: slug }),
  ]);
  if (!category) notFound();

  return (
    <Container className="space-y-6 py-8">
      <PageHeader
        title={category.name}
        lead={category.description ?? sq.category.lead(category.name)}
      />
      <CategoryChips categories={categories} activeSlug={category.slug} pathname={routes.deals} />
      <p className="text-sm text-zinc-600">{sq.deals.count(deals.length)}</p>
      {deals.length > 0 ? <DealGrid deals={deals} /> : <EmptyState title={sq.deals.emptyTitle} />}
    </Container>
  );
}
