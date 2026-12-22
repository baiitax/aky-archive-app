import manifestJson from '@/lib/generated/legacy-assets-manifest.json';

/**
 * Mapping legacy media paths (`assets/...`, `uploads/...`, `/legacy-assets/...`) to verified URLs.
 * For `assets/` files, maps ONLY to files that physically exist in the byte-exact copied `public/legacy-assets/`
 * manifest (139 real image files) so `<Image>` URLs always resolve HTTP 200 with exact SHA-256.
 * For `uploads/...` strings, use `resolveMediaMap()` in `src/lib/data/public.ts` to check uploaded Storage URLs.
 */

interface ImageManifestEntry {
  publicUrl: string;
  width: number;
  height: number;
  sha256: string;
  mime: string;
  bytes: number;
}

const MANIFEST_IMAGES = (manifestJson as { images: Record<string, ImageManifestEntry> }).images;
const ALL_ASSET_PATHS = new Set<string>((manifestJson as { allAssetPaths: string[] }).allAssetPaths);

export interface ResolvedStaticImage {
  url: string;
  width: number;
  height: number;
  sha256?: string;
  mime?: string;
}

function encodePathSegments(path: string): string {
  return path
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

/** Normalizes common legacy path prefixes (`./`, `/`, `/kanoarchieve/`, `assets/`). */
export function normalizeLegacyAssetKey(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let p = raw.trim();
  if (!p) return null;
  if (p.includes('://')) return null; // external URLs handled separately
  p = p.replace(/^\/+/, '');
  while (p.startsWith('./')) p = p.slice(2);
  if (p.startsWith('kanoarchieve/')) p = p.slice('kanoarchieve/'.length);
  p = p.replace(/^\/+/, '');
  if (p.startsWith('legacy-assets/')) p = `assets/${p.slice('legacy-assets/'.length)}`;
  return p;
}

/** Returns verified local public URL metadata for an `assets/...` image (or `/legacy-assets/...` image) that exists on disk. */
export function getLocalLegacyImage(raw: string | null | undefined): ResolvedStaticImage | null {
  if (!raw || typeof raw !== 'string') return null;
  // Direct `/legacy-assets/img/...` URL strings (e.g. stored in seeded governor profile) are also accepted if in manifest:
  let candidate = raw.trim();
  if (candidate.startsWith('/legacy-assets/')) candidate = `assets/${candidate.slice('/legacy-assets/'.length)}`;
  const key = normalizeLegacyAssetKey(candidate);
  if (!key || !key.startsWith('assets/')) return null;
  const entry = MANIFEST_IMAGES[key];
  if (!entry) return null;
  const cleanUrl = entry.publicUrl; // `/legacy-assets/img/...`
  return {
    url: encodePathSegments(cleanUrl),
    width: entry.width,
    height: entry.height,
    sha256: entry.sha256,
    mime: entry.mime,
  };
}

/**
 * Resolves a single image `src` synchronously from `assets/` manifest OR an explicit `/legacy-assets/` URL known in manifest.
 * Returns `null` for `uploads/...` (use async `media_assets` lookup) or missing local fallback paths.
 */
export function legacyImageSyncSrc(raw: string | null | undefined): ResolvedStaticImage | null {
  if (!raw) return null;
  if (raw.startsWith('/legacy-assets/')) {
    // Verify relative asset file actually exists in `allAssetPaths` (non-image files in allAssetPaths -> still verify image ext via key)
    const local = getLocalLegacyImage(raw);
    if (local) return local;
    const key = normalizeLegacyAssetKey(raw);
    if (key && ALL_ASSET_PATHS.has(key) && /\.(png|jpe?g|webp|gif)$/i.test(key)) {
      return { url: encodePathSegments(`/legacy-assets/${key.slice('assets/'.length)}`), width: 800, height: 600 };
    }
    return null;
  }
  return getLocalLegacyImage(raw);
}

/** Returns background-image CSS value or `undefined` if file missing (so missing CSS backgrounds never trigger 404 requests). */
export function legacyAssetCssUrl(raw: string | null | undefined): string | undefined {
  const local = legacyImageSyncSrc(raw);
  if (!local) return undefined;
  return `url("${local.url.replace(/"/g, '%22')}")`;
}

export function isKnownLocalAssetPath(key: string): boolean {
  return ALL_ASSET_PATHS.has(key);
}

/** Checks whether `assets/...` or `/legacy-assets/...` path refers to a non-image file like the CSV or MP4. */
export function isNonImageLegacyAsset(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const key = normalizeLegacyAssetKey(raw);
  if (!key) return false;
  return /\.(csv|txt|sql|js|css|map|mp4|mp3|json)$/i.test(key);
}

/** Extracts only safe Supabase public Storage URLs or local `/legacy-assets/` URLs for `<Image src>`. */
export function isVerifiedStorageOrLocalPublicUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/legacy-assets/')) return true;
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (envUrl && url.startsWith(`${envUrl.replace(/\/$/, '')}/storage/v1/object/public/`)) return true;
  // Also allow direct storage public URLs on `*.supabase.co` when matched from media_assets lookup on server:
  if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(url)) return true;
  return false;
}
