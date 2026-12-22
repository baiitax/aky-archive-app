import 'server-only';

import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_HEADER_ARTWORK_PATH = '/images/headers/executive-grid-header-blank.jpg';
export const MISSION_ARTWORK_PATH = '/images/headers/executive-grid-mission.jpg';

/**
 * Returns `src` only when it is a local `/images/...` asset that physically exists
 * inside `public/` — otherwise returns `null` so callers fall back to geometric
 * emerald/brass surfaces instead of emitting a broken <Image> or 404 request.
 */
export function existingPublicImage(src: string | null | undefined): string | null {
  if (!src || !src.startsWith('/images/')) return null;
  if (src.includes('..') || src.includes('\\')) return null;
  const rel = src.replace(/^\/+/, '');
  const publicDir = path.join(process.cwd(), 'public');
  const full = path.resolve(publicDir, rel);
  if (!full.startsWith(publicDir + path.sep)) return null;
  try {
    return fs.existsSync(full) && fs.statSync(full).isFile() ? src : null;
  } catch {
    return null;
  }
}

export function defaultHeaderArtwork(): string | null {
  return existingPublicImage(DEFAULT_HEADER_ARTWORK_PATH);
}
