import "server-only";

import { parseServerEnv, type ServerEnv } from "./env";

/**
 * Secret, server-only environment. Importing this file from a Client Component fails the build.
 * Never log these values.
 */
export const serverEnv: ServerEnv = parseServerEnv({
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
  IP_HASH_SECRET: process.env.IP_HASH_SECRET,
});
