import "server-only";

import { parseServerEnv, type ServerEnv } from "./env";

/**
 * Server-only secrets. `server-only` makes any client-component import a build error,
 * so these values can never reach the browser bundle.
 */
export const serverEnv: ServerEnv = parseServerEnv({
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  IP_HASH_SECRET: process.env.IP_HASH_SECRET,
});
