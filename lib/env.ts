import { z } from "zod";

/**
 * Environment validation (public, browser-safe values only).
 * Server-only secrets live in `lib/env.server.ts`.
 *
 * Every variable is optional in Milestone 2; later milestones tighten the schema
 * as features start to depend on them. Error messages name variables, never values.
 */

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const optionalHttpUrl = z.preprocess(emptyToUndefined, z.url({ protocol: /^https?$/ }).optional());

/**
 * The Supabase client appends `/rest/v1`, `/auth/v1`, … itself, so the variable must be the
 * project origin only. A pasted API URL (`…/rest/v1/`) otherwise builds without complaint and
 * fails at the first query with PGRST125 (seen on a Vercel preview, 2026-11-30).
 */
const optionalSupabaseUrl = z.preprocess(
  emptyToUndefined,
  z
    .url({ protocol: /^https?$/ })
    .refine(
      (value) => {
        const url = new URL(value);
        return url.pathname === "/" && url.search === "" && url.hash === "";
      },
      { message: "must be the project URL only (https://<project-ref>.supabase.co), no path" },
    )
    .transform((value) => new URL(value).origin)
    .optional(),
);

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalHttpUrl,
  NEXT_PUBLIC_SUPABASE_URL: optionalSupabaseUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
  NEXT_PUBLIC_MAP_TILE_URL: z.preprocess(
    emptyToUndefined,
    z.string().startsWith("https://", { message: "must start with https://" }).optional(),
  ),
  NEXT_PUBLIC_MAP_API_KEY: optionalString,
});

export const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: optionalString,
  TURNSTILE_SECRET_KEY: optionalString,
  IP_HASH_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(32, { message: "must be at least 32 characters" }).optional(),
  ),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

type EnvInput = Readonly<Record<string, string | undefined>>;

function parseOrThrow<T extends z.ZodType>(schema: T, input: EnvInput, label: string): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    // z.prettifyError lists paths and messages only; input values are never echoed.
    throw new Error(`Invalid ${label} environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function parsePublicEnv(input: EnvInput): PublicEnv {
  return parseOrThrow(publicEnvSchema, input, "public");
}

export function parseServerEnv(input: EnvInput): ServerEnv {
  return parseOrThrow(serverEnvSchema, input, "server");
}

/**
 * Next.js inlines `NEXT_PUBLIC_*` only when referenced literally, so each one is listed.
 */
export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  NEXT_PUBLIC_MAP_API_KEY: process.env.NEXT_PUBLIC_MAP_API_KEY,
});

type SiteUrlInput = EnvInput & {
  readonly NEXT_PUBLIC_SITE_URL?: string;
  readonly VERCEL_ENV?: string;
  readonly VERCEL_PROJECT_PRODUCTION_URL?: string;
  readonly VERCEL_URL?: string;
};

/**
 * Canonical site origin for metadata (Open Graph, canonical links).
 * Order: explicit NEXT_PUBLIC_SITE_URL → Vercel production domain → Vercel deployment URL → localhost.
 */
export function resolveSiteUrl(input: SiteUrlInput): URL {
  // Validated (http/https only) before use; an invalid value throws instead of being ignored.
  const { NEXT_PUBLIC_SITE_URL: explicit } = parsePublicEnv({
    NEXT_PUBLIC_SITE_URL: input.NEXT_PUBLIC_SITE_URL,
  });
  if (explicit) {
    return new URL(explicit);
  }
  if (input.VERCEL_ENV === "production" && input.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${input.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (input.VERCEL_URL) {
    return new URL(`https://${input.VERCEL_URL}`);
  }
  return new URL("http://localhost:3000");
}

/**
 * Demo (mock) data may appear locally and on Vercel previews, never on the production
 * deployment (CLAUDE.md rule 8, ADR-017). Production keeps the "coming soon" page until
 * real data exists (Milestone 4+).
 */
export function isDemoDataAllowed(input: EnvInput & { readonly VERCEL_ENV?: string }): boolean {
  return input.VERCEL_ENV !== "production";
}
