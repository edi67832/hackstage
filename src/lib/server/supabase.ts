// Server-only Supabase client using the service role / secret key.
// Never import this file from a "use client" component.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const g = globalThis as unknown as { __cmSupabase?: SupabaseClient };

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
  );
}

export function getSupabaseAdmin(): SupabaseClient {
  if (g.__cmSupabase) return g.__cmSupabase;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  g.__cmSupabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return g.__cmSupabase;
}
