/**
 * Deterministic URL slug helpers. Never mutate source titles — only compute derived `slug` strings.
 * Used by migration script, snapshot/slug-map generator, and admin create/update Server Actions.
 */
export function slugify(input: string): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/₦/g, 'ngn') // Naira sign -> letters so slugs stay meaningful
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180)
    .replace(/-+$/g, '');
  return normalized || 'record';
}

export interface SlugSourceItem {
  title: string;
  legacy_id: number | null;
}

/**
 * Deterministically computes unique slugs for an ordered list of items.
 * For migration, pass items sorted by legacy_id ascending so suffixes are stable on every run.
 */
export function buildDeterministicSlugs(items: SlugSourceItem[]): Map<number | null, string> {
  const result = new Map<number | null, string>();
  const used = new Set<string>();
  const sorted = [...items].sort((a, b) => (a.legacy_id ?? Number.MAX_SAFE_INTEGER) - (b.legacy_id ?? Number.MAX_SAFE_INTEGER));
  for (const item of sorted) {
    const base = slugify(item.title);
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${n}`;
      n += 1;
    }
    used.add(candidate);
    result.set(item.legacy_id, candidate);
  }
  return result;
}

export function shortRandomSuffix(): string {
  return Math.random().toString(36).slice(2, 7);
}
