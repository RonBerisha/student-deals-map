/**
 * Baseline security headers applied to every route (next.config.ts).
 *
 * CSP note: Next.js inlines small bootstrap scripts, so `script-src` needs
 * 'unsafe-inline' until a nonce-based CSP is introduced (that requires dynamic
 * rendering and is evaluated in Milestone 8). Map tiles, Supabase and Turnstile
 * origins are added to the policy in the milestones that introduce them.
 */

export type SecurityHeaderOptions = {
  /** Development mode: allows 'unsafe-eval' (React dev tooling) and skips upgrade-insecure-requests. */
  readonly isDev: boolean;
};

export type Header = { readonly key: string; readonly value: string };

export function buildContentSecurityPolicy({ isDev }: SecurityHeaderOptions): string {
  const directives: string[] = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }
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
