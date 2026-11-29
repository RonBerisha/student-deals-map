import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";
import { publicEnv } from "@/lib/env";

/**
 * Cookie-less Supabase client for public reads (PROJECT_PLAN §5.3/§5.4): publishable key →
 * `anon` role, so RLS and column grants are the only gate. No session, no cookies — the results
 * are cacheable with `'use cache'`. Never use the secret key here.
 */
export type PublicClient = SupabaseClient<Database>;

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY " +
        "(.env.local for local development, Vercel environment variables for deployments).",
    );
    this.name = "SupabaseConfigError";
  }
}

let client: PublicClient | undefined;

export function getPublicClient(): PublicClient {
  const url = publicEnv.NEXT_PUBLIC_SUPABASE_URL;
  const key = publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new SupabaseConfigError();
  client ??= createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}
