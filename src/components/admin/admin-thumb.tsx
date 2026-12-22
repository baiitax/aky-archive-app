import Image from 'next/image';
import { resolveSingleImage } from '@/lib/data/public';
import { getLocalLegacyImage } from '@/lib/legacy-assets';

/**
 * Admin thumbnail preview — resolves images through `resolveSingleImage` (verified legacy paths, Storage URLs
 * or `media_assets` only; never emits raw `uploads/` URLs). Renders fallback placeholder image if needed.
 */
export async function AdminThumb({
  raw,
  alt = '',
  width = 72,
  height = 54,
  fallbackLegacyPath = 'assets/img/archive/projects.jpeg',
}: {
  raw?: string | null;
  alt?: string;
  width?: number;
  height?: number;
  fallbackLegacyPath?: string;
}) {
  const resolved = raw ? await resolveSingleImage(raw) : null;
  const fallback = getLocalLegacyImage(fallbackLegacyPath);
  const src = resolved?.url ?? fallback?.url ?? null;
  if (!src) {
    return <span className="text-muted small">—</span>;
  }
  return (
    <Image
      src={src}
      alt={alt || 'Image'}
      width={width}
      height={height}
      style={{ objectFit: 'cover', borderRadius: 4 }}
      className="rounded shadow-sm"
      unoptimized
    />
  );
}
