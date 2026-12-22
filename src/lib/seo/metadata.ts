import type { Metadata } from 'next';
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  OG_IMAGE_ALT,
  SITE_NAME,
  SITE_URL,
  absoluteSiteUrl,
} from './site-config';

/**
 * Strips HTML tags and decodes common named/numeric HTML entities, returning clean plain text
 * without collapsing string meaning into broken HTML (never leaves `<` or `>` characters behind).
 */
export function toPlainText(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return '';
  let text = input
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/<[^>]*$/g, ' ');

  // Decode entities AFTER stripping tags so `&lt;...&gt;` cannot turn back into markup.
  text = text
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&lt;/gi, ' ')
    .replace(/&gt;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0*39;|&#x0*27;/gi, "'")
    .replace(/&rsquo;|&#8217;/gi, '’')
    .replace(/&lsquo;|&#8216;/gi, '‘')
    .replace(/&rdquo;|&#8221;/gi, '”')
    .replace(/&ldquo;|&#8220;/gi, '“')
    .replace(/&mdash;|&#8212;/gi, '—')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&hellip;|&#8230;/gi, '…')
    .replace(/&bull;|&#8226;/gi, '•')
    .replace(/&amp;|&#38;/gi, '&')
    .replace(/&#x([0-9a-fA-F]{1,6});/g, (_, hex: string) => {
      const cp = parseInt(hex, 16);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return ' ';
      return String.fromCodePoint(cp);
    })
    .replace(/&#(\d{1,7});/g, (_, dec: string) => {
      const cp = Number(dec);
      if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return ' ';
      return String.fromCodePoint(cp);
    });

  // Remove any literal angle brackets produced by decoding so meta strings never resemble markup.
  text = text.replace(/[<>]/g, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Produces a clean, tag-free, entity-decoded meta description capped at `maxLen` characters.
 * Trims on the last word boundary before the limit and appends a single `…` character (never cuts mid-word).
 */
export function toPlainMetaDescription(htmlOrText: string | null | undefined, maxLen = 158): string {
  const clean = toPlainText(htmlOrText);
  if (!clean || maxLen <= 0) return '';
  if (clean.length <= maxLen) return clean;

  const room = Math.max(1, maxLen - 1); // reserve 1 char for the ellipsis
  const hardSlice = clean.slice(0, room);
  const lastSpace = hardSlice.lastIndexOf(' ');
  const baseRaw = lastSpace >= Math.floor(room * 0.5) ? hardSlice.slice(0, lastSpace) : hardSlice;
  const base = baseRaw.replace(/[\s,;:\-–—.…]+$/, '');
  const result = `${base || clean.slice(0, room)}…`;
  return result.length <= maxLen ? result : result.slice(0, maxLen);
}

/** Strips query strings (`?page=1`, `utm_*`, filter params) and hashes so canonical paths are clean and stable. */
export function cleanCanonicalPath(pathOrUrl: string): string {
  const raw = (pathOrUrl || '/').trim();
  let p = raw;
  try {
    if (/^https?:\/\//i.test(raw)) {
      p = new URL(raw).pathname;
    }
  } catch {
    // fall through to string slicing
  }
  p = p.split('#')[0].split('?')[0].trim();
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/{2,}/g, '/').replace(/\/+$/, '');
  return p === '' ? '/' : p;
}

export interface CoverImageCandidate {
  url: string | null | undefined;
  width?: number | null;
  height?: number | null;
  alt?: string | null;
}

type OgImageEntry = {
  url: string;
  width: number;
  height: number;
  alt: string;
  type?: string;
};

const DEFAULT_OG_ENTRY: OgImageEntry = {
  url: DEFAULT_OG_IMAGE,
  width: DEFAULT_OG_IMAGE_WIDTH,
  height: DEFAULT_OG_IMAGE_HEIGHT,
  alt: OG_IMAGE_ALT,
  type: 'image/jpeg',
};

/**
 * Only accept image URLs that are reliable for social scrapers (WhatsApp / LinkedIn often reject WebP):
 * must be `https://` (or local `/` public path — never protocol-relative `//evil` or data:) and point to JPEG/PNG.
 */
export function isSocialSafeJpegOrPng(url: string | null | undefined): url is string {
  if (!url || typeof url !== 'string') return false;
  const t = url.trim();
  if (!t || t.startsWith('//') || t.startsWith('data:')) return false;
  let pathnamePart = '';
  try {
    if (t.startsWith('https://')) {
      pathnamePart = new URL(t).pathname;
    } else if (t.startsWith('/images/') || t.startsWith('/legacy-assets/')) {
      // Only known local public asset roots that exist on disk (never unverified `/uploads/...` paths!)
      pathnamePart = t.split('?')[0].split('#')[0];
    } else {
      return false; // reject bare relative uploads paths like `uploads/foo.jpg` (could 404!)
    }
  } catch {
    return false;
  }
  return /\.(jpe?g|png)$/i.test(pathnamePart);
}

/**
 * Builds `og:image` entries:
 * - Homepage & module indexes (`coverImages` omitted) -> always the flagship hero `/images/og/aky-archive-og.jpg`.
 * - Details passing `coverImages` -> include verified JPEG/PNG cover(s) (max 2) PLUS the hero OG image as fallback,
 *   or just the hero OG image when the record has no verified cover (prevents 404 `/uploads/...` thumbnails!).
 */
function buildOgImages(
  coverImages?: (CoverImageCandidate | null | undefined)[] | null
): OgImageEntry[] {
  if (!coverImages || coverImages.length === 0) return [DEFAULT_OG_ENTRY];
  const seen = new Set<string>();
  const list: OgImageEntry[] = [];
  for (const c of coverImages) {
    if (!c || !isSocialSafeJpegOrPng(c.url)) continue;
    const rawUrl = c.url.trim();
    const resolvedUrl = rawUrl.startsWith('https://') ? rawUrl : rawUrl; // Next resolves `/...` via metadataBase
    const key = resolvedUrl.startsWith('https://') ? resolvedUrl : absoluteSiteUrl(resolvedUrl);
    if (seen.has(key)) continue;
    seen.add(key);
    const w = c.width && Number.isFinite(c.width) && c.width > 0 ? Math.round(c.width) : DEFAULT_OG_IMAGE_WIDTH;
    const h = c.height && Number.isFinite(c.height) && c.height > 0 ? Math.round(c.height) : DEFAULT_OG_IMAGE_HEIGHT;
    list.push({
      url: resolvedUrl,
      width: w,
      height: h,
      alt: toPlainMetaDescription(c.alt, 155) || OG_IMAGE_ALT,
      type: /\.png$/i.test(resolvedUrl.split('?')[0]) ? 'image/png' : 'image/jpeg',
    });
    if (list.length >= 2) break;
  }
  list.push(DEFAULT_OG_ENTRY);
  return list;
}

export interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path: string;
  /** Use `{ absolute: title }` (bypasses `%s | AKY Archive` template) — for the homepage full official title. */
  absoluteTitle?: boolean;
  /** Explicit `openGraph.title` / `twitter.title` (defaults to clean `title`). */
  socialTitle?: string;
  socialDescription?: string;
  keywords?: string[];
  robots?: Metadata['robots'];
  ogType?: 'website' | 'article';
  publishedTime?: string | null;
  modifiedTime?: string | null;
  authors?: string[];
  /** Verified record cover images to feature ahead of the flagship hero fallback (omit on all top-level pages). */
  coverImages?: (CoverImageCandidate | null | undefined)[];
}

/**
 * Canonical, de-duplicated metadata builder for all public static and dynamic routes.
 * Always sets `alternates.canonical`, `openGraph.url`, explicit `openGraph.images` and `twitter` so
 * parent `openGraph` fields never cause unexpected image arrays or missing tags.
 */
export function buildPageMetadata(options: BuildPageMetadataOptions): Metadata {
  const {
    title,
    description,
    path,
    absoluteTitle = false,
    socialTitle,
    socialDescription,
    keywords,
    robots,
    ogType = 'website',
    publishedTime,
    modifiedTime,
    authors,
    coverImages,
  } = options;

  const cleanPath = cleanCanonicalPath(path);
  const cleanTitle = toPlainText(title) || 'AKY Archive';
  const cleanDesc = toPlainMetaDescription(description, 160) || toPlainMetaDescription(`${cleanTitle} — AKY Archive, official digital archive of Kano State Government.`, 158);
  const cleanSocialTitle = socialTitle ? toPlainText(socialTitle) : cleanTitle;
  const cleanSocialDesc = socialDescription
    ? toPlainMetaDescription(socialDescription, 200)
    : cleanDesc;

  const ogUrl = cleanPath === '/' ? SITE_URL : `${SITE_URL}${cleanPath}`;
  const images = buildOgImages(coverImages);
  const twitterPrimaryUrl = images[0].url.startsWith('https://') ? images[0].url : `${SITE_URL}${images[0].url}`;

  const ogBase = {
    locale: 'en_NG',
    siteName: SITE_NAME,
    url: ogUrl,
    title: cleanSocialTitle,
    description: cleanSocialDesc,
    images,
  };

  const openGraph: Metadata['openGraph'] =
    ogType === 'article'
      ? {
          ...ogBase,
          type: 'article' as const,
          ...(publishedTime ? { publishedTime } : {}),
          ...(modifiedTime ? { modifiedTime } : {}),
          ...(authors && authors.length > 0 ? { authors } : {}),
        }
      : { ...ogBase, type: 'website' as const };

  return {
    title: absoluteTitle ? { absolute: cleanTitle } : cleanTitle,
    description: cleanDesc,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: { canonical: cleanPath },
    ...(robots ? { robots } : {}),
    openGraph,
    twitter: {
      card: 'summary_large_image',
      title: cleanSocialTitle,
      description: cleanSocialDesc,
      images: [twitterPrimaryUrl],
    },
  };
}


/** Metadata for missing slugs — noindexed and never canonicalized to a broken URL. */
export function notFoundSeoMetadata(): Metadata {
  // `robots: {}` avoids inheriting root `index, follow` and avoids duplicating Next's built-in NonIndex `noindex` tag.
  return {
    title: { absolute: 'Record Not Found' },
    robots: {},
  };
}
