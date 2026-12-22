'use client';

import { useEffect } from 'react';
import { getBrowserSupabaseClient } from '@/lib/supabase/client';

/**
 * Non-blocking view counter increment calling Postgres SECURITY DEFINER RPC `increment_archive_view`
 * (whitelist-only table updates; no service-role key in browser!) — once per browser session via `sessionStorage`
 * (mirrors legacy PHP session deduplication while scoping key by table + id).
 */
export function ViewIncrement({ table, itemId }: { table: string; itemId: string }) {
  useEffect(() => {
    const key = `aky_viewed_${table}_${itemId}`;
    try {
      if (window.sessionStorage.getItem(key) === '1') return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      // sessionStorage unavailable — continue once
    }
    const sb = getBrowserSupabaseClient();
    if (!sb) return;
    sb.rpc('increment_archive_view', { target_table: table, target_id: itemId }).then(
      () => undefined,
      () => undefined
    );
  }, [table, itemId]);

  return null;
}
