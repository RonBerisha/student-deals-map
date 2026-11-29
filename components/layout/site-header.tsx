import Link from "next/link";
import { MapPin } from "lucide-react";

import { Container } from "@/components/ui/layout";
import { MainNav } from "@/components/layout/main-nav";
import { routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-[1000] border-b border-zinc-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link
          href={routes.home}
          className="flex min-h-11 items-center gap-2 text-base font-semibold tracking-tight text-zinc-900"
        >
          <span className="flex size-8 items-center justify-center rounded-control bg-zinc-900 text-white">
            <MapPin aria-hidden="true" className="size-4" strokeWidth={2} />
          </span>
          {sq.meta.siteName}
        </Link>
        <MainNav />
      </Container>
    </header>
  );
}
