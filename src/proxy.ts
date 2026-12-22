import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import phpRedirectMap from '@/lib/generated/php-redirect-map.json';
import slugMapJson from '@/lib/generated/legacy-slug-map.json';

const PHP_MAP: Record<string, string> = phpRedirectMap;
const PHP_MAP_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(PHP_MAP).map(([k, v]) => [k.toLowerCase(), v])
);
const SLUG_MAP = slugMapJson as Record<string, Record<string, string>>;

const SECURITY_HEADERS: [string, string][] = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'SAMEORIGIN'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-DNS-Prefetch-Control', 'off'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), fullscreen=(self)'],
];

const DETAIL_PHP_TO_ROUTE: Record<string, { group: string; routeBase: string }> = {
  'project-details.php': { group: 'projects', routeBase: '/projects' },
  'news-details.php': { group: 'news', routeBase: '/news' },
  'press-release-details.php': { group: 'press', routeBase: '/press-releases' },
  'council-meeting-details.php': { group: 'council', routeBase: '/council-meetings' },
  'visitation-details.php': { group: 'visitations', routeBase: '/governor-visitations' },
};

const EXTLESS_DETAIL_TO_ROUTE: Record<string, { group: string; routeBase: string }> = {
  '/project-details': DETAIL_PHP_TO_ROUTE['project-details.php'],
  '/news-details': DETAIL_PHP_TO_ROUTE['news-details.php'],
  '/press-release-details': DETAIL_PHP_TO_ROUTE['press-release-details.php'],
  '/council-meeting-details': DETAIL_PHP_TO_ROUTE['council-meeting-details.php'],
  '/visitation-details': DETAIL_PHP_TO_ROUTE['visitation-details.php'],
};

const ADMIN_EDIT_DYNAMIC: Record<string, { base: string; mode: 'edit' | 'view' | 'message' }> = {
  'edit-project.php': { base: '/admin/projects', mode: 'edit' },
  'edit-news.php': { base: '/admin/news', mode: 'edit' },
  'edit-press-release.php': { base: '/admin/press-releases', mode: 'edit' },
  'edit-council-meeting.php': { base: '/admin/council-meetings', mode: 'edit' },
  'edit-governor-gallery.php': { base: '/admin/governors-gallery', mode: 'edit' },
  'edit-gallery-image.php': { base: '/admin/governors-gallery', mode: 'edit' },
  'edit-governor-visitation.php': { base: '/admin/governor-visitations', mode: 'edit' },
  'edit-governor-routine.php': { base: '/admin/routine', mode: 'edit' },
  'edit-video.php': { base: '/admin/video-gallery', mode: 'edit' },
  'edit-user.php': { base: '/admin/users', mode: 'edit' },
  'view-council-meeting.php': { base: '/admin/council-meetings', mode: 'view' },
  'view-press-release.php': { base: '/admin/press-releases', mode: 'view' },
  'view-contact-message.php': { base: '/admin/contact-messages', mode: 'message' },
};

function applySecurityHeaders(res: NextResponse): NextResponse {
  for (const [k, v] of SECURITY_HEADERS) res.headers.set(k, v);
  return res;
}

function redirect301(to: URL): NextResponse {
  const res = NextResponse.redirect(to, 301);
  return applySecurityHeaders(res);
}

function cleanQueryParams(sp: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams();
  for (const [k, v] of sp.entries()) {
    if (k === 'csrf_token' || k === 'action' || k === 'id') continue;
    next.append(k, v);
  }
  return next;
}

function slugFor(group: string, numericId: string): string | null {
  const m = SLUG_MAP[group];
  if (!m) return null;
  return m[numericId] ?? null;
}

/**
 * Attempts to resolve legacy public `.php` or legacy non-`.php` URLs into real HTTP 301 redirects.
 * Returns null when pathname is a modern clean route.
 */
function resolveLegacyRedirect(request: NextRequest): URL | null {
  let pathname = request.nextUrl.pathname.replace(/\/+$/, '') || '/';
  const rawPathname = request.nextUrl.pathname;

  // Never expose shared include/c as source text.
  if (pathname === '/include/c') {
    const u = request.nextUrl.clone();
    u.pathname = '/council-meetings';
    u.search = '';
    return u;
  }

  // Strip legacy `/kanoarchieve` hardcoded base prefix.
  if (pathname === '/kanoarchieve' || pathname.startsWith('/kanoarchieve/')) {
    const rest = pathname.slice('/kanoarchieve'.length) || '/';
    if (rest.startsWith('/assets/')) {
      const u = request.nextUrl.clone();
      u.pathname = `/legacy-assets/${rest.slice('/assets/'.length)}`;
      return u;
    }
    pathname = rest.replace(/\/+$/, '') || '/';
  }

  const relKey = pathname.replace(/^\/+/, '');
  const lowerRel = relKey.toLowerCase();

  // Legacy Contact.php (uppercase file) and broken lowercase contact.php link -> both 301 to /contact.
  if (lowerRel === 'contact.php' || lowerRel === 'contact.php/') {
    const u = request.nextUrl.clone();
    u.pathname = '/contact';
    u.search = cleanQueryParams(request.nextUrl.searchParams).toString() ? `?${cleanQueryParams(request.nextUrl.searchParams).toString()}` : '';
    return u;
  }

  // Dynamic detail `.php` files — resolve ?id=N -> canonical slug in one 301 hop when known.
  const detailBase = lowerRel.startsWith('admin/') ? null : Object.entries(DETAIL_PHP_TO_ROUTE).find(([k]) => `${k}` === lowerRel)?.[1];
  if (detailBase) {
    const u = request.nextUrl.clone();
    const idVal = request.nextUrl.searchParams.get('id');
    if (idVal && /^\d+$/.test(idVal)) {
      const slug = slugFor(detailBase.group, idVal);
      u.pathname = `${detailBase.routeBase}/${slug ?? idVal}`;
      u.search = '';
    } else {
      u.pathname = detailBase.routeBase;
      u.search = cleanQueryParams(request.nextUrl.searchParams).toString() ? `?${cleanQueryParams(request.nextUrl.searchParams).toString()}` : '';
    }
    return u;
  }

  // Admin edit/view .php with numeric id (or UUID) -> clean admin routes (never auth-gated before 301 so `.php` URLs return 301).
  const lowerBaseName = lowerRel.split('/').pop() ?? '';
  const adminInfo = lowerRel.startsWith('admin/') ? ADMIN_EDIT_DYNAMIC[lowerBaseName] : undefined;
  if (adminInfo) {
    const u = request.nextUrl.clone();
    const idVal = request.nextUrl.searchParams.get('id');
    if (idVal && (/^\d+$/.test(idVal) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idVal))) {
      if (adminInfo.mode === 'edit') u.pathname = `${adminInfo.base}/${idVal}/edit`;
      else u.pathname = `${adminInfo.base}/${idVal}`;
    } else {
      u.pathname = adminInfo.base;
    }
    u.search = '';
    return u;
  }

  if (lowerRel === 'download-meeting.php') {
    const u = request.nextUrl.clone();
    const idVal = request.nextUrl.searchParams.get('id');
    if (idVal && /^\d+$/.test(idVal)) {
      u.pathname = `/api/documents/${idVal}`;
      u.search = '';
    } else {
      u.pathname = '/council-meetings';
      u.search = '';
    }
    return u;
  }

  if (lowerRel === 'load-more-gallery.php') {
    const u = request.nextUrl.clone();
    u.pathname = '/api/gallery';
    const nextSp = new URLSearchParams();
    for (const k of ['offset', 'limit']) {
      const v = request.nextUrl.searchParams.get(k);
      if (v !== null) nextSp.set(k, v);
    }
    u.search = nextSp.toString() ? `?${nextSp.toString()}` : '';
    return u;
  }

  if (lowerRel === 'forms/contact.php') {
    const u = request.nextUrl.clone();
    u.pathname = '/contact';
    u.search = '';
    return u;
  }

  // Generic exact map from all 127 legacy `.php` files.
  const mappedBase = PHP_MAP[relKey] ?? PHP_MAP_LOWER[lowerRel] ?? (lowerRel.endsWith('.php') ? PHP_MAP_LOWER[lowerRel] : undefined);
  if (mappedBase) {
    const u = request.nextUrl.clone();
    u.pathname = mappedBase;
    const cleaned = cleanQueryParams(request.nextUrl.searchParams).toString();
    u.search = cleaned ? `?${cleaned}` : '';
    return u;
  }

  // Extensionless legacy detail URLs used by `index.php` glance links (`project-details?id=...` etc.)
  const extDetail = EXTLESS_DETAIL_TO_ROUTE[pathname];
  if (extDetail) {
    const u = request.nextUrl.clone();
    const idVal = request.nextUrl.searchParams.get('id');
    if (idVal && /^\d+$/.test(idVal)) {
      const slug = slugFor(extDetail.group, idVal);
      u.pathname = `${extDetail.routeBase}/${slug ?? idVal}`;
      u.search = '';
    } else {
      u.pathname = extDetail.routeBase;
      u.search = '';
    }
    return u;
  }

  // Extra legacy `.php` names referenced in links/redirects/.ini that were missing or moved (301 to working routes).
  const EXTRA_PHP_301: Record<string, string> = {
    'gallery-details.php': '/governors-gallery',
    'weekly-recap-details.php': '/weekly-recap',
  'governor-routine.php': '/admin/routine',
  'add-governor-routine.php': '/admin/routine/new',
  'dashboard.php': '/admin',
  'login.php': '/admin/login',
  'sidebar.php': '/admin',
  'config.php': '/',
  'data.php': '/',
  'page-visits-analytics.php': '/admin/analytics/page-visits',
  'projects-analytics.php': '/admin/analytics/projects',
  'news-analytics.php': '/admin/analytics/news',
  'council-meetings-analytics.php': '/admin/analytics/council-meetings',
  'press-releases-analytics.php': '/admin/analytics/press-releases',
  'governor-visitations-analytics.php': '/admin/analytics/governor-visitations',
    'contact_actions.php': '/admin/contact-messages',
    'settings_actions.php': '/admin/settings',
    'videos.php': '/admin/video-gallery',
    'buttons.php': '/admin',
    'typography.php': '/admin',
    'basic_elements.php': '/admin',
    'chartjs.php': '/admin',
    'basic-table.php': '/admin',
    'feather-icons.php': '/admin',
    'documentation.php': '/admin',
  };
  if (lowerRel.startsWith('admin/')) {
    const basenameLower = lowerRel.split('/').pop() ?? '';
    if (EXTRA_PHP_301[basenameLower]) {
      const u = request.nextUrl.clone();
      u.pathname = EXTRA_PHP_301[basenameLower];
      u.search = '';
      return u;
    }
  } else if (lowerRel.startsWith('pages/') && lowerRel.endsWith('.php')) {
    const u = request.nextUrl.clone();
    u.pathname = '/admin';
    u.search = '';
    return u;
  }
  const extraBase = EXTRA_PHP_301[lowerRel.split('/').pop() ?? ''];
  if (extraBase && lowerRel.endsWith('.php')) {
    const u = request.nextUrl.clone();
    u.pathname = extraBase;
    u.search = '';
    return u;
  }

  // Catch-all fallback for ANY remaining `.php` request path -> real 301 to a clean route (never serves PHP).
  if (lowerRel.endsWith('.php') || rawPathname.toLowerCase().endsWith('.php')) {
    const u = request.nextUrl.clone();
    u.pathname = pathname.startsWith('/admin') ? '/admin' : '/';
    u.search = '';
    return u;
  }

  // .ini / legacy clean-ish URL prefixes (council-meeting/{id}, project/{id}, visitation/{id}, gallery/{id}) — singular prefixes!
  const singularMatch = pathname.match(/^\/(council-meeting|visitation|project|gallery)\/([^/]+)(?:\/.*)?$/);
  if (singularMatch) {
    const [, kind, idOrSlug] = singularMatch;
    const u = request.nextUrl.clone();
    u.search = '';
    if (kind === 'council-meeting') {
      u.pathname = `/council-meetings/${slugFor('council', idOrSlug) ?? idOrSlug}`;
    } else if (kind === 'visitation') {
      u.pathname = `/governor-visitations/${slugFor('visitations', idOrSlug) ?? idOrSlug}`;
    } else if (kind === 'project') {
      u.pathname = `/projects/${slugFor('projects', idOrSlug) ?? idOrSlug}`;
    } else {
      u.pathname = '/governors-gallery';
    }
    return u;
  }

  // Numeric clean IDs -> canonical slug 301 (`/news/2` -> `/news/<slug>` etc.), leaving clean slug URLs untouched.
  const cleanNumeric = pathname.match(/^\/(news|projects|press-releases|council-meetings|governor-visitations)\/(\d+)$/);
  if (cleanNumeric) {
    const [, plural, numStr] = cleanNumeric;
    const group = plural === 'news' ? 'news' : plural === 'projects' ? 'projects' : plural === 'press-releases' ? 'press' : plural === 'council-meetings' ? 'council' : 'visitations';
    const slug = slugFor(group, numStr);
    if (slug) {
      const u = request.nextUrl.clone();
      u.pathname = `${plural === 'news' ? '/news' : '/' + plural}/${slug}`;
      u.search = '';
      return u;
    }
  }

  // /gallery or /gallery/{id} legacy aliases -> clean governors-gallery.
  if (pathname === '/gallery' || pathname.startsWith('/gallery/')) {
    const u = request.nextUrl.clone();
    u.pathname = '/governors-gallery';
    u.search = '';
    return u;
  }

  // Keep rawPathname referenced so lint understands intentional usage of original pathname (slashes normalized above).
  void rawPathname;
  return null;
}

const PUBLIC_ADMIN_AUTH_PATHS = new Set(['/admin/login', '/admin/forgot-password', '/admin/reset-password']);

export async function proxy(request: NextRequest): Promise<NextResponse> {
  // 1. Legacy `.php` / legacy URL real HTTP 301 redirects run first (so `.php` URLs always get 301).
  const legacyTarget = resolveLegacyRedirect(request);
  if (legacyTarget) {
    return redirect301(legacyTarget);
  }

  // 2. Supabase session cookie refresh via `getClaims()` with getAll/setAll forwarding onto requests, responses and redirects.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const hasValidSupabaseEnv =
    typeof supabaseUrl === 'string' &&
    (supabaseUrl.startsWith('https://') || supabaseUrl.startsWith('http://')) &&
    typeof publishableKey === 'string' &&
    publishableKey.length >= 10 &&
    !publishableKey.includes('replace_me');

  let supabaseResponse = NextResponse.next({ request });
  let isAuthenticated = false;

  if (hasValidSupabaseEnv) {
    try {
      const supabase = createServerClient(supabaseUrl as string, publishableKey as string, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => {
              supabaseResponse.cookies.set(name, value, options);
            });
          },
        },
      });
      const { data } = await supabase.auth.getClaims();
      isAuthenticated = Boolean(data?.claims?.sub);
    } catch {
      isAuthenticated = false;
    }
  }

  const pathname = request.nextUrl.pathname;
  const isAdminProtectedPath = (pathname === '/admin' || pathname.startsWith('/admin/')) && !PUBLIC_ADMIN_AUTH_PATHS.has(pathname);

  if (isAdminProtectedPath && !isAuthenticated) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/admin/login';
    loginUrl.search = '';
    const redirectRes = NextResponse.redirect(loginUrl, 307);
    supabaseResponse.cookies.getAll().forEach((c) => redirectRes.cookies.set(c));
    applySecurityHeaders(redirectRes);
    redirectRes.headers.set('Cache-Control', 'private, no-store, max-age=0');
    return redirectRes;
  }

  // Never cache authenticated responses or admin responses in shared cache.
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-') || c.name.includes('auth-token'));
  if (isAuthenticated || hasAuthCookie || pathname.startsWith('/admin') || supabaseResponse.cookies.getAll().length > 0) {
    supabaseResponse.headers.set('Cache-Control', 'private, no-store, max-age=0');
  }

  return applySecurityHeaders(supabaseResponse);
}

export const config = {
  matcher: [
    /*
     * Run proxy on legacy URLs, pages, API calls and admin routes; skip static Next internals and copied byte-exact assets.
     */
    '/((?!_next/static|_next/image|legacy-assets/|legacy-admin-images/|legacy-public-bundle\\.css|legacy-admin-styles/).*)',
  ],
};
