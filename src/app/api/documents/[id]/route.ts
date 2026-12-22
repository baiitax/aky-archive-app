import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIpFromHeaders, hashIpAddress } from '@/lib/security/ip-hash';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const dlLimiter = new SlidingWindowRateLimiter({ windowMs: 60_000, maxHits: 60 });

function safeDownloadName(name: string | null | undefined, fallback: string): string {
  const raw = (name || fallback).replace(/["\r\n\\]/g, '').replace(/[^A-Za-z0-9._ -]/g, '_').slice(0, 120);
  return raw || fallback;
}

/**
 * Secure document download endpoint:
 * - Looks up published non-deleted council meeting (`kind=council` default) or press release (`?kind=press`) PDF metadata.
 * - Downloads actual binary via Supabase Storage (`archive-documents`) using normal publishable-key server client (NOT service role).
 * - Increments `download_count` via atomic SECURITY DEFINER RPC `increment_document_download`.
 * - Returns PDF bytes with `X-Content-Type-Options: nosniff`, `X-SHA256-Checksum` (SHA-256 of actual bytes), `Content-Disposition` and `Cache-Control: no-store`.
 * - When binary is absent (uploads/ gitignored and no file uploaded yet), returns clean 404 JSON (no fake/empty PDFs).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const kindParam = new URL(request.url).searchParams.get('kind');
  const isPress = kindParam === 'press';
  const isInline = new URL(request.url).searchParams.get('inline') === '1';
  const table = isPress ? 'press_releases' : 'council_meetings';

  const rl = dlLimiter.hit(`doc:${hashIpAddress(getClientIpFromHeaders(request.headers)) ?? 'anon'}`);
  if (!rl.success) {
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
  }

  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Document not available.' }, { status: 404 });
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const isInt = /^\d+$/.test(id);
  if (!isUuid && !isInt) {
    return NextResponse.json({ error: 'Document not available.' }, { status: 400 });
  }

  const baseQuery = supabase
    .from(table)
    .select('id, title, pdf_path, pdf_storage_path, pdf_filename, pdf_mime_type, sha256_checksum')
    .eq('content_status', 'published')
    .is('deleted_at', null);

  const { data: row } = await (isUuid ? baseQuery.eq('id', id).maybeSingle() : baseQuery.eq('legacy_id', Number(id)).maybeSingle());
  if (!row) {
    return NextResponse.json({ error: 'Document not available.' }, { status: 404 });
  }

  const r = row as Record<string, unknown>;
  const recId = String(r.id);
  const pdfStoragePath = (r.pdf_storage_path as string | null) ?? null;
  const pdfPath = (r.pdf_path as string | null) ?? null;

  let bytes: Uint8Array | null = null;
  let mimeType = (r.pdf_mime_type as string | null) || 'application/pdf';

  // Path 1: dedicated Storage path on meeting row -> download via Supabase Storage client (`archive-documents`)
  if (pdfStoragePath) {
    const { data } = await supabase.storage.from('archive-documents').download(pdfStoragePath);
    if (data) {
      const arr = await data.arrayBuffer();
      bytes = new Uint8Array(arr);
    }
  }

  // Path 2: `media_assets` match by original `legacy_path` (= pdf_path) -> download Storage object
  if (!bytes && pdfPath) {
    const { data: maRows } = await supabase
      .from('media_assets')
      .select('storage_bucket, storage_path, public_url, mime_type')
      .eq('legacy_path', pdfPath)
      .not('public_url', 'is', null)
      .limit(1);

    const ma = (maRows?.[0] as Record<string, unknown> | undefined) ?? undefined;
    const bucket = (ma?.storage_bucket as string) || 'archive-documents';
    const stPath = (ma?.storage_path as string | null) || null;
    if (stPath) {
      const { data } = await supabase.storage.from(bucket).download(stPath);
      if (data) {
        const arr = await data.arrayBuffer();
        bytes = new Uint8Array(arr);
        mimeType = (ma?.mime_type as string | null) || mimeType;
      }
    } else if (typeof ma?.public_url === 'string' || pdfPath.startsWith('http')) {
      // Path 3: public URL already on row -> fetch bytes server-side (public Storage URL -> verified host or same origin relative path)
      const fetchUrl = (ma?.public_url as string) || pdfPath;
      try {
        const sbEnvUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
        const allowedHost = sbEnvUrl ? new URL(sbEnvUrl).hostname : null;
        const fu = new URL(fetchUrl);
        if (allowedHost && fu.hostname === allowedHost && fu.pathname.startsWith('/storage/v1/object/public/')) {
          const resp = await fetch(fetchUrl, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
          if (resp.ok) {
            const ab = await resp.arrayBuffer();
            bytes = new Uint8Array(ab);
            mimeType = resp.headers.get('content-type') || mimeType;
          }
        }
      } catch {
        bytes = null;
      }
    }
  }

  if (!bytes || bytes.byteLength === 0) {
    // Binary not present (uploads/ absent from repo and not yet uploaded) -> clean 404, never fake PDFs.
    return NextResponse.json({ error: 'Document not available.' }, { status: 404 });
  }

  // Increment download counter via RPC (`increment_document_download`) non-blocking for user
  if (!isInline) {
    void supabase.rpc('increment_document_download', { doc_id: recId, kind: isPress ? 'press' : 'council' }).then(
      () => undefined,
      () => undefined
    );
  }

  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  const fallback = isPress ? `press-release-${recId}.pdf` : `meeting-${recId}.pdf`;
  const fname = safeDownloadName(r.pdf_filename as string | null, fallback);

  const bodyBuffer = new Uint8Array(bytes.byteLength);
  bodyBuffer.set(bytes);

  return new NextResponse(bodyBuffer.buffer, {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `${isInline && mimeType === 'application/pdf' ? 'inline' : 'attachment'}; filename="${fname}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-SHA256-Checksum': sha256,
      'Cache-Control': 'private, no-store, max-age=0',
    },
  });
}
