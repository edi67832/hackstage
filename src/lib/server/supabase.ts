// Server-only Supabase client using the service role / secret key.
// Never import this file from a "use client" component.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { localFetch } from "./local-db";

const g = globalThis as unknown as { __cmDatabase?: { url: string; key: string; client: SupabaseClient } };

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
  );
}

/** True on a dev server without Supabase keys: everything is kept in a file on this computer. Never in production. */
export function usesLocalDatabase(): boolean {
  return process.env.NODE_ENV === "development" && !isSupabaseConfigured();
}

export function getSupabaseAdmin(): SupabaseClient {
  const local = usesLocalDatabase();
  const url = local ? "http://local-database" : process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = local ? "local" : process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  // Made again when the keys change, so editing .env.local works without restarting the dev server.
  if (g.__cmDatabase?.url !== url || g.__cmDatabase.key !== key) {
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(local && { global: { fetch: localFetch } }),
    });
    g.__cmDatabase = { url, key, client };
  }
  return g.__cmDatabase.client;
}
