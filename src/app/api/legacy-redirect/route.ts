import { NextResponse } from 'next/server';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import phpMapJson from '@/lib/generated/php-redirect-map.json';
import slugMapJson from '@/lib/generated/legacy-slug-map.json';

const PHP_MAP = phpMapJson as Record<string, string>;
const SLUG_MAP = slugMapJson as Record<string, Record<string, string>>;

function isSafeInternalDestination(d: string): boolean {
  return d.startsWith('/') && !d.startsWith('//') && !d.includes('://') && !d.includes('\\');
}

/**
 * Resolves a legacy `path` query param (e.g. `/project/2`, `/news-details.php?id=2` or stored `legacy_redirects` path)
 * to a real HTTP 301 `Location` response.
 */
export async function GET(request: Request) {
  const u = new URL(request.url);
  const rawPath = (u.searchParams.get('path') ?? '').trim();
  if (!rawPath || !rawPath.startsWith('/')) {
    return NextResponse.json({ found: false }, { status: 400 });
  }

  // Handle full legacy query like `/project-details.php?id=2`
  let cleanPath = rawPath;
  let queryId: string | null = null;
  const qIdx = rawPath.indexOf('?');
  if (qIdx !== -1) {
    cleanPath = rawPath.slice(0, qIdx);
    queryId = new URLSearchParams(rawPath.slice(qIdx + 1)).get('id');
  }

  const origin = u.origin;
  const make301 = (destPath: string, query: string) => {
    const target = new URL(destPath, origin);
    if (query && !query.includes('://')) target.search = query;
    return NextResponse.redirect(target, 301);
  };

  const relKey = cleanPath.replace(/^\/+/, '');
  if (cleanPath.startsWith('/admin/') || relKey === 'admin') {
    // Avoid unexpected redirect chains for admin private routes (go through clean admin route)
  }

  if (queryId && /^\d+$/.test(queryId)) {
    const lookup: Record<string, { group: string; base: string }> = {
      'project-details.php': { group: 'projects', base: '/projects' },
      'news-details.php': { group: 'news', base: '/news' },
      'press-release-details.php': { group: 'press', base: '/press-releases' },
      'council-meeting-details.php': { group: 'council', base: '/council-meetings' },
      'visitation-details.php': { group: 'visitations', base: '/governor-visitations' },
    };
    const m = lookup[relKey.toLowerCase()];
    if (m) {
      const slug = SLUG_MAP[m.group]?.[queryId] ?? queryId;
      return make301(`${m.base}/${slug}`, '');
    }
  }

  if (Object.prototype.hasOwnProperty.call(PHP_MAP, relKey)) {
    return make301(PHP_MAP[relKey], '');
  }

  // Check `legacy_redirects` DB table via normal Supabase server client (anon RLS SELECT allowed on public URL mappings)
  const sb = await getServerSupabaseClient();
  if (sb) {
    const { data } = await sb
      .from('legacy_redirects')
      .select('destination, status_code')
      .eq('legacy_path', cleanPath)
      .maybeSingle();
    const row = data as { destination?: string; status_code?: number } | null;
    if (row?.destination && isSafeInternalDestination(row.destination)) {
      return NextResponse.redirect(new URL(row.destination, origin), 301);
    }
  }

  return NextResponse.json({ found: false }, { status: 404 });
}
