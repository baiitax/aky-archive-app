import 'server-only';

import { getServerSupabaseClient } from '@/lib/supabase/server';

export interface VerifiedPdfMeta {
  hasPdf: boolean;
  byteSize: number | null;
  sha256: string | null;
  downloadCount: number;
  fileName: string | null;
}

export const NO_PDF_META: VerifiedPdfMeta = {
  hasPdf: false,
  byteSize: null,
  sha256: null,
  downloadCount: 0,
  fileName: null,
};

const HEX64 = /^[0-9a-f]{64}$/i;

function isVerifiedStorageUrl(u: string | null | undefined): boolean {
  if (!u) return false;
  const sbUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  try {
    const parsed = new URL(u);
    if (sbUrl && parsed.origin === new URL(sbUrl).origin && parsed.pathname.startsWith('/storage/v1/object/public/')) return true;
  } catch {
    return false;
  }
  return false;
}

/**
 * Computes verified PDF availability + real file size / SHA-256 ONLY where actual bytes exist in Storage.
 * `uploads/...` rows without a matching `media_assets` Storage object with non-null `storage_path` yield `hasPdf: false`.
 */
async function getPdfMetaForTable(
  table: 'council_meetings' | 'press_releases',
  ids: string[]
): Promise<Record<string, VerifiedPdfMeta>> {
  const out: Record<string, VerifiedPdfMeta> = {};
  for (const id of ids) out[id] = { ...NO_PDF_META };
  if (ids.length === 0) return out;

  const sb = await getServerSupabaseClient();
  if (!sb) return out; // Offline snapshot: 949 uploads/ PDFs/images are absent — never pretend bytes exist.

  try {
    const { data: rows, error } = await sb
      .from(table)
      .select('id, pdf_path, pdf_storage_path, pdf_filename, sha256_checksum, download_count')
      .in('id', ids)
      .eq('content_status', 'published')
      .is('deleted_at', null);
    if (error || !rows) return out;

    const records = rows as unknown as Record<string, unknown>[];
    // Also fetch pdf_byte_size on council_meetings (press_releases byte size comes from media_assets)
    const extraById = new Map<string, number | null>();
    if (table === 'council_meetings') {
      const { data: sizeRows } = await sb.from('council_meetings').select('id, pdf_byte_size').in('id', ids);
      for (const sr of (sizeRows ?? []) as Record<string, unknown>[]) {
        const n = Number(sr.pdf_byte_size);
        extraById.set(String(sr.id), Number.isFinite(n) && sr.pdf_byte_size !== null ? n : null);
      }
    }

    const pdfPaths = [...new Set(records.map((r) => (r.pdf_path ? String(r.pdf_path) : '')).filter(Boolean))];
    const maMap = new Map<string, { byte_size: number | null; sha256_checksum: string | null; storage_path: string | null; public_url: string | null; original_filename: string | null }>();
    if (pdfPaths.length > 0) {
      const { data: maRows } = await sb
        .from('media_assets')
        .select('legacy_path, byte_size, sha256_checksum, storage_path, public_url, original_filename')
        .in('legacy_path', pdfPaths)
        .limit(2000);
      for (const ma of (maRows ?? []) as Record<string, unknown>[]) {
        const key = String(ma.legacy_path ?? '');
        if (ma.storage_path || isVerifiedStorageUrl(ma.public_url as string | null)) {
          maMap.set(key, {
            byte_size: ma.byte_size == null ? null : Number(ma.byte_size),
            sha256_checksum: ma.sha256_checksum ? String(ma.sha256_checksum) : null,
            storage_path: ma.storage_path ? String(ma.storage_path) : null,
            public_url: ma.public_url ? String(ma.public_url) : null,
            original_filename: ma.original_filename ? String(ma.original_filename) : null,
          });
        }
      }
    }

    for (const r of records) {
      const id = String(r.id);
      const pdfPath = r.pdf_path ? String(r.pdf_path) : '';
      const storagePath = r.pdf_storage_path ? String(r.pdf_storage_path) : '';
      const directStorageUrl = isVerifiedStorageUrl(r.pdf_path as string | null) || isVerifiedStorageUrl(r.pdf_storage_path as string | null);
      const ma = pdfPath ? maMap.get(pdfPath) : undefined;
      const hasPdf = Boolean(storagePath || directStorageUrl || (ma && (ma.storage_path || isVerifiedStorageUrl(ma.public_url))));
      const sizeCandidate = extraById.get(id) ?? (ma && ma.byte_size && ma.byte_size > 0 ? ma.byte_size : null);
      const shaCandidate = (r.sha256_checksum ? String(r.sha256_checksum) : null) ?? (ma?.sha256_checksum ?? null);
      const dl = Number(r.download_count ?? 0);
      out[id] = {
        hasPdf,
        byteSize: hasPdf && sizeCandidate !== null && Number.isFinite(sizeCandidate) && sizeCandidate >= 0 ? sizeCandidate : null,
        sha256: shaCandidate && HEX64.test(shaCandidate) ? shaCandidate.toLowerCase() : null,
        downloadCount: hasPdf && Number.isFinite(dl) && dl >= 0 ? dl : 0,
        fileName: (r.pdf_filename ? String(r.pdf_filename) : null) ?? ma?.original_filename ?? null,
      };
    }
  } catch {
    // Never surface DB errors on public pages; default to conservative "no verified PDF"
  }

  return out;
}

export function getCouncilPdfMetaMap(ids: string[]): Promise<Record<string, VerifiedPdfMeta>> {
  return getPdfMetaForTable('council_meetings', ids);
}

export function getPressPdfMetaMap(ids: string[]): Promise<Record<string, VerifiedPdfMeta>> {
  return getPdfMetaForTable('press_releases', ids);
}
