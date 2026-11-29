import Link from "next/link";

import { Container } from "@/components/ui/layout";
import { routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";

const links = [
  { href: routes.about, label: sq.footer.about },
  { href: routes.submit, label: sq.footer.forBusinesses },
  { href: routes.privacy, label: sq.footer.privacy },
  { href: routes.terms, label: sq.footer.terms },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-zinc-50">
      <Container className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-600">
          <span className="font-medium text-zinc-900">{sq.meta.siteName}</span> ·{" "}
          {sq.footer.tagline}
        </p>
        <nav aria-label={sq.footer.linksLabel}>
          <ul className="flex flex-wrap gap-x-1 gap-y-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center px-2 text-sm text-zinc-600 hover:text-zinc-900 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </footer>
  );
}

export function DemoBanner() {
  return (
    <p
      role="note"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900"
    >
      {sq.demo.banner}
    </p>
  );
}

export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-[1100] rounded-control bg-zinc-900 px-4 py-3 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
    >
      {sq.a11y.skipToContent}
    </a>
  );
}
