import { z } from "zod";

/**
 * Environment schemas.
 *
 * Variables are optional until the milestone that first uses them, at which point they become
 * required here. Empty strings (as copied from `.env.example`) are treated as "not set".
 *
 * This module contains no secret values and is safe to import anywhere. Secret variables are
 * read only in `lib/env.server.ts`, which is guarded by `server-only`.
 */

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalHttpUrl = z.preprocess(emptyToUndefined, z.url({ protocol: /^https?$/ }).optional());

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: optionalHttpUrl,
  NEXT_PUBLIC_SUPABASE_URL: optionalHttpUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalString,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: optionalString,
  // Tile URL templates contain `{z}/{x}/{y}` placeholders, so only the scheme is checked.
  NEXT_PUBLIC_MAP_TILE_URL: z.preprocess(
    emptyToUndefined,
    z.string().startsWith("https://").optional(),
  ),
  NEXT_PUBLIC_MAP_API_KEY: optionalString,
});

export const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: optionalString,
  TURNSTILE_SECRET_KEY: optionalString,
  IP_HASH_SECRET: z.preprocess(emptyToUndefined, z.string().min(32).optional()),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parsePublicEnv(input: Record<string, string | undefined>): PublicEnv {
  const result = publicEnvSchema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid public environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function parseServerEnv(input: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(input);
  if (!result.success) {
    // Only variable names and rule violations are reported, never the values.
    throw new Error(`Invalid server environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/**
 * `NEXT_PUBLIC_*` variables are inlined at build time only when referenced literally,
 * so each one is listed explicitly.
 */
export const publicEnv: PublicEnv = parsePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL,
  NEXT_PUBLIC_MAP_API_KEY: process.env.NEXT_PUBLIC_MAP_API_KEY,
});

type SiteUrlInput = Readonly<Record<string, string | undefined>> & {
  NEXT_PUBLIC_SITE_URL?: string | undefined;
  VERCEL_ENV?: string | undefined;
  VERCEL_PROJECT_PRODUCTION_URL?: string | undefined;
  VERCEL_URL?: string | undefined;
};

/**
 * Canonical site URL: explicit setting first, then Vercel's system variables
 * (production domain in production, deployment URL in previews), then localhost.
 */
export function resolveSiteUrl(input: SiteUrlInput): URL {
  if (input.NEXT_PUBLIC_SITE_URL) return new URL(input.NEXT_PUBLIC_SITE_URL);
  if (input.VERCEL_ENV === "production" && input.VERCEL_PROJECT_PRODUCTION_URL) {
    return new URL(`https://${input.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (input.VERCEL_URL) return new URL(`https://${input.VERCEL_URL}`);
  return new URL("http://localhost:3000");
}
