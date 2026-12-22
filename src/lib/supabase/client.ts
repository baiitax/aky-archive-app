'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublicSupabaseEnv } from '@/lib/supabase/env';

let browserSingleton: SupabaseClient | null = null;

/**
 * Browser Supabase client singleton using the public publishable key only.
 * Returns null if Supabase public env vars are not configured yet (callers must handle null).
 */
export function getBrowserSupabaseClient(): SupabaseClient | null {
  const env = getPublicSupabaseEnv();
  if (!env) return null;
  if (!browserSingleton) {
    browserSingleton = createBrowserClient(env.url, env.publishableKey);
  }
  return browserSingleton;
}

export function isBrowserSupabaseConfigured(): boolean {
  return getBrowserSupabaseClient() !== null;
}
