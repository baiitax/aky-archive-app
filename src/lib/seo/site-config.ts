/**
 * Shared SEO constants & canonical URL resolution for AKY Archive.
 * Pure constants only — safe to import from server pages, layouts, sitemap, robots, and builders.
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://aky-archive.vercel.app').replace(/\/$/, '');
export const SITE_NAME = 'AKY Archive — Kano State Digital Archive';
export const SITE_APPLICATION_NAME = 'AKY Archive';

export const DEFAULT_OG_IMAGE = '/images/og/aky-archive-og.jpg';
export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT =
  'AKY Archive — Kano State Digital Archive documenting governance, projects, and public records';

export const BRAND_LOGO_PATH = '/legacy-assets/img/logo.webp';
export const BRAND_LOGO_WIDTH = 556;
export const BRAND_LOGO_HEIGHT = 560;

export const SITE_DEFAULT_TITLE =
  'AKY Archive — Official Digital Archive of the Executive Governor of Kano State';

export const SITE_META_DESCRIPTION =
  'Official digital archive of Kano State Government documenting Governor Abba Kabir Yusuf’s projects, executive council records, news, press releases, and media.';

export const SOCIAL_OG_TITLE = 'AKY Archive — Official Digital Archive of Kano State';
export const SOCIAL_OG_DESCRIPTION =
  'Explore official projects, executive council records, press releases, and public media documenting Governor Abba Kabir Yusuf’s administration in Kano State.';

export const SITE_PUBLISHER_ORG_NAME = 'Office of the Executive Governor of Kano State';
export const SITE_META_ATTRIBUTION =
  'Office of the Executive Governor of Kano State — Digital Archive';

export const SITE_KEYWORDS = [
  'AKY Archive',
  'Kano State Government',
  'Governor Abba Kabir Yusuf',
  'Kano State Digital Archive',
  'Kano Projects Tracker',
  'Kano Executive Council',
  'Kano Press Releases',
  'Kano State News',
];

/** Returns an absolute https:// URL on SITE_URL for a relative path (and normalizes root to trailing slash). */
export function absoluteSiteUrl(pathname = '/'): string {
  if (pathname.startsWith('https://') || pathname.startsWith('http://')) return pathname;
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (clean === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${clean.replace(/\/+$/, '')}`;
}
