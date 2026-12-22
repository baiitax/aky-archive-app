import 'server-only';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseEnv } from '@/lib/supabase/env';

/**
 * Per-request Supabase server client using @supabase/ssr and Next cookies() `getAll` / `setAll`.
 * `setAll` is wrapped in try/catch because React Server Components may not mutate cookies;
 * `proxy.ts` handles session cookie refresh on outgoing responses.
 * Returns null when public Supabase env vars are not configured (public pages fall back cleanly).
 */
export async function getServerSupabaseClient(): Promise<SupabaseClient | null> {
  const env = getPublicSupabaseEnv();
  if (!env) return null;

  const cookieStore = await cookies();
  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component render — `proxy.ts` refreshes/sets cookies on responses.
        }
      },
    },
  });
}

/**
 * Anonymous server client without user cookies — for public reads that should still work
 * inside request contexts where cookies() writes are restricted, or lightweight queries.
 */
export async function getServerSupabaseClientWithCookies(): Promise<SupabaseClient | null> {
  return getServerSupabaseClient();
}
