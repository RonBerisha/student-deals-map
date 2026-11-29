import { DemoBanner, SiteFooter, SkipLink } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ComingSoon } from "@/components/layout/coming-soon";
import { isDemoDataAllowed } from "@/lib/env";

/**
 * Public site shell. Until real data exists, the production deployment shows only the
 * "coming soon" page; demo pages are for local development and PR previews (ADR-017).
 */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  if (!isDemoDataAllowed(process.env)) {
    return <ComingSoon />;
  }
  return (
    <>
      <SkipLink />
      <DemoBanner />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
