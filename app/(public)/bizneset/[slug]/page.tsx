import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { CategoryIcon } from "@/components/ui/category-icon";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Container, EmptyState } from "@/components/ui/layout";
import { DealCard } from "@/components/deals/deal-card";
import {
  BusinessContact,
  DirectionsButton,
  OpeningHours,
} from "@/components/businesses/business-details";
import { MapLoader } from "@/components/map/map-loader";
import { getBusiness, getBusinessSlugs } from "@/lib/data/catalog";
import { getTileConfig } from "@/lib/map/tiles";
import { categoryPath, routes } from "@/lib/routes";
import { isDemoDataAllowed } from "@/lib/env";
import { sq } from "@/lib/i18n/sq";

/** Placeholder keeps the build valid when there is no data (Cache Components needs ≥ 1 param). */
const NO_BUSINESS = "nuk-ka";

/**
 * Allowed to block: known slugs are prerendered (fast anyway), and unknown slugs must answer
 * with a real HTTP 404 instead of a streamed shell with status 200 (soft 404).
 */
export const instant = false;

export async function generateStaticParams() {
  const slugs = await getBusinessSlugs();
  return (slugs.length > 0 ? slugs : [NO_BUSINESS]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/bizneset/[slug]">): Promise<Metadata> {
  // Production shows only "coming soon" (ADR-017): nothing on the page depends on the URL there,
  // so metadata must not either, or Next.js fails the build (blocking-prerender-metadata-runtime).
  if (!isDemoDataAllowed(process.env)) return {};
  const business = await getBusiness((await params).slug);
  if (!business) return { title: sq.notFound.title };
  const description =
    business.description ?? `${business.category.name} · ${business.address}, ${business.city}`;
  return {
    title: business.name,
    description,
    openGraph: { title: business.name, description, type: "website" },
  };
}

/** FR-6 business page (JSON-LD, gallery and the report flow are completed in Milestone 6). */
export default async function BusinessPage({ params }: PageProps<"/bizneset/[slug]">) {
  const business = await getBusiness((await params).slug);
  if (!business) notFound();

  return (
    <Container className="space-y-8 py-8">
      <Link
        href={routes.deals}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {sq.business.backToDeals}
      </Link>

      <header className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-3">
          <Link
            href={categoryPath(business.category.slug)}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 hover:underline"
          >
            <CategoryIcon icon={business.category.icon} />
            {business.category.name}
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">{business.name}</h1>
          {business.description ? (
            <p className="max-w-2xl text-base text-zinc-600">{business.description}</p>
          ) : null}
          <DirectionsButton business={business} />
        </div>
        {/* 16:9 cover (§9); on mobile it sits above the title. */}
        <ImagePlaceholder
          icon={business.category.icon}
          ratio="16:9"
          className="-order-1 lg:order-none"
        />
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="offers-title" className="space-y-4">
          <h2 id="offers-title" className="text-lg font-semibold text-zinc-900">
            {sq.business.offers}
          </h2>
          {business.deals.length > 0 ? (
            <ul className="space-y-4">
              {business.deals.map((deal) => (
                <li key={deal.id}>
                  <DealCard deal={deal} showBusiness={false} headingLevel="h3" />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={sq.business.noOffers} />
          )}
        </section>

        <aside className="space-y-6">
          <section
            aria-labelledby="contact-title"
            className="space-y-2 rounded-card border border-zinc-200 p-4"
          >
            <h2 id="contact-title" className="text-sm font-semibold text-zinc-900">
              {sq.business.contact}
            </h2>
            <BusinessContact business={business} />
          </section>

          {business.openingHours ? (
            <section
              aria-labelledby="hours-title"
              className="space-y-2 rounded-card border border-zinc-200 p-4"
            >
              <h2 id="hours-title" className="text-sm font-semibold text-zinc-900">
                {sq.business.hours}
              </h2>
              <OpeningHours hours={business.openingHours} />
            </section>
          ) : null}

          <section aria-labelledby="location-title" className="space-y-2">
            <h2 id="location-title" className="text-sm font-semibold text-zinc-900">
              {sq.business.locationTitle}
            </h2>
            <div className="h-56 overflow-hidden rounded-card border border-zinc-200">
              <MapLoader
                businesses={[business]}
                tiles={getTileConfig()}
                focus={business}
                zoom={16}
              />
            </div>
          </section>
        </aside>
      </div>
    </Container>
  );
}
