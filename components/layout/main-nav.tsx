"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { buttonClasses } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import { sq } from "@/lib/i18n/sq";
import { cn } from "@/lib/utils/cn";

const links = [
  { href: routes.deals, label: sq.nav.deals },
  { href: routes.map, label: sq.nav.map },
] as const;

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Primary navigation: inline from `sm`, a native <details> disclosure below it — it works before
 * hydration and without JavaScript. Keyed by pathname, so it closes after navigating.
 */
export function MainNav() {
  const pathname = usePathname();

  const linkClass = (href: string) =>
    cn(
      "inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium transition-colors duration-150",
      isActive(pathname, href)
        ? "text-zinc-900 underline underline-offset-8"
        : "text-zinc-600 hover:text-zinc-900",
    );

  return (
    <nav aria-label={sq.nav.label}>
      <ul className="hidden items-center gap-1 sm:flex">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={linkClass(link.href)}
            >
              {link.label}
            </Link>
          </li>
        ))}
        <li className="ml-2">
          <Link href={routes.submit} className={buttonClasses("primary")}>
            {sq.nav.submit}
          </Link>
        </li>
      </ul>

      <details key={pathname} className="group sm:hidden">
        <summary
          aria-label={sq.nav.menu}
          className="flex size-11 cursor-pointer list-none items-center justify-center rounded-control text-zinc-900 hover:bg-zinc-100 [&::-webkit-details-marker]:hidden"
        >
          <Menu aria-hidden="true" className="size-5 group-open:hidden" />
          <X aria-hidden="true" className="hidden size-5 group-open:block" />
        </summary>
        <div className="absolute inset-x-0 top-16 border-b border-zinc-200 bg-white shadow-sm">
          <ul className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(pathname, link.href) ? "page" : undefined}
                  className={cn(linkClass(link.href), "w-full")}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Link href={routes.submit} className={buttonClasses("primary", "w-full")}>
                {sq.nav.submit}
              </Link>
            </li>
          </ul>
        </div>
      </details>
    </nav>
  );
}
