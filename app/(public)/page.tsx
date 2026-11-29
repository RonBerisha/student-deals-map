import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Map as MapIcon, Store } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Container } from "@/components/ui/layout";
import { DealCard } from "@/components/deals/deal-card";
import { SearchBar } from "@/components/search/search-bar";
import { getCategories, getLatestVerifiedDeals } from "@/lib/data/catalog";
import { categoryPath, routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

export default async function HomePage() {
  const [categories, latest] = await Promise.all([getCategories(), getLatestVerifiedDeals(6)]);

  return (
    <>
      <section className="border-b border-zinc-200 bg-zinc-50">
        <Container className="py-12 sm:py-16">
          <p className="text-sm font-medium text-zinc-600">{sq.home.eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
            {sq.home.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg">
            {sq.home.lead}
          </p>
          <SearchBar className="mt-8 max-w-2xl" />
        </Container>
      </section>

      <Container className="space-y-14 py-12">
        <section aria-labelledby="categories-title" className="space-y-4">
          <h2 id="categories-title" className="text-lg font-semibold text-zinc-900">
            {sq.home.categoriesTitle}
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={categoryPath(category.slug)}
                  className="flex min-h-14 items-center gap-3 rounded-card border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-900 transition-colors duration-150 hover:border-zinc-300 hover:bg-zinc-50"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-zinc-100 text-zinc-700">
                    <CategoryIcon icon={category.icon} />
                  </span>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="latest-title" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <h2 id="latest-title" className="text-lg font-semibold text-zinc-900">
              {sq.home.latestTitle}
            </h2>
            <Link
              href={routes.deals}
              className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-zinc-700 hover:text-zinc-900"
            >
              {sq.home.seeAll}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((deal) => (
              <li key={deal.id} className="flex">
                <DealCard deal={deal} className="w-full" />
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <CtaCard
            icon={<MapIcon aria-hidden="true" className="size-5" />}
            title={sq.home.mapTitle}
            text={sq.home.mapText}
            href={routes.map}
            cta={sq.home.mapCta}
          />
          <CtaCard
            icon={<Store aria-hidden="true" className="size-5" />}
            title={sq.home.businessTitle}
            text={sq.home.businessText}
            href={routes.submit}
            cta={sq.home.businessCta}
            variant="secondary"
          />
        </section>
      </Container>
    </>
  );
}

type CtaCardProps = {
  readonly icon: ReactNode;
  readonly title: string;
  readonly text: string;
  readonly href: string;
  readonly cta: string;
  readonly variant?: "primary" | "secondary";
};

function CtaCard({ icon, title, text, href, cta, variant = "primary" }: CtaCardProps) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-zinc-200 bg-white p-6">
      <span className="flex size-10 items-center justify-center rounded-control bg-zinc-100 text-zinc-800">
        {icon}
      </span>
      <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
      <p className="text-sm text-zinc-600">{text}</p>
      <ButtonLink href={href} variant={variant} className="mt-auto self-start">
        {cta}
      </ButtonLink>
    </div>
  );
}
