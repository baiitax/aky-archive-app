import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * SERVICE ROLE CLIENT — server-only (`import 'server-only'`), never `NEXT_PUBLIC_`.
 *
 * Allowed uses ONLY (per strict security policy):
 *  1. CLI data migration scripts (which also instantiate their own service-role client via `process.env.SUPABASE_SERVICE_ROLE_KEY`).
 *  2. Strictly gated `super_admin` user provisioning Server Actions (inside `src/app/admin/(protected)/users/actions.ts`),
 *     which FIRST verify `await supabase.auth.getUser()` AND `requireRole('super_admin')` + Zod before calling this.
 *
 * NEVER use this client in public pages, public APIs, view counters, comments, likes, contact forms, or general CRUD.
 */
export function createAdminSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('Supabase server configuration is not available.');
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
