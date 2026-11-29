/**
 * Baseline security headers applied to every route (next.config.ts).
 *
 * CSP note: Next.js inlines small bootstrap scripts, so `script-src` needs
 * 'unsafe-inline' until a nonce-based CSP is introduced (that requires dynamic
 * rendering and is evaluated in Milestone 8). Supabase and Turnstile origins are
 * added to the policy in the milestones that introduce them.
 *
 * No `upgrade-insecure-requests`: every source is 'self' or an explicit https origin and HSTS
 * already forces HTTPS, so it added nothing in production — while WebKit applies it even on
 * http://localhost, which broke all assets when E2E-testing the production build (M3 finding).
 */

export type SecurityHeaderOptions = {
  /** Development mode: allows 'unsafe-eval' (React dev tooling). */
  readonly isDev: boolean;
  /** Extra image origins, e.g. the configured map tile server (`https://host`, no paths). */
  readonly imageOrigins?: readonly string[];
};

export type Header = { readonly key: string; readonly value: string };

const ORIGIN = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i;

export function buildContentSecurityPolicy({
  isDev,
  imageOrigins = [],
}: SecurityHeaderOptions): string {
  // Only well-formed https origins are accepted, so env input can never inject directives.
  const extraImages = imageOrigins.filter((origin) => ORIGIN.test(origin));
  const directives: string[] = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' blob: data:", ...extraImages].join(" "),
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  return directives.join("; ");
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): Header[] {
  return [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    // Two years, subdomains included. No `preload` until the production domain is final (D-11).
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      // geolocation=(self): the "nearby" feature asks for the user's location on this origin only.
      value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=(), browsing-topics=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
