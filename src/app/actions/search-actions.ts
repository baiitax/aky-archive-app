'use server';

import { runArchiveSearch } from '@/lib/data/search';
import type { ArchiveSearchHit } from '@/lib/data/search';

export async function paletteSearchAction(query: string): Promise<ArchiveSearchHit[]> {
  const clean = (query || '').trim().slice(0, 120);
  if (!clean) return [];
  const res = await runArchiveSearch(clean, 'all');
  return res.items.slice(0, 14);
}
