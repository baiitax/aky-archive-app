import 'server-only';

import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AuthGuardError, requireRole, type AuthContext } from '@/lib/auth/guards';
import type { AppRole } from '@/lib/models';
import { slugify } from '@/lib/slug';
import { parseJsonStringArray } from '@/lib/text';
import { extensionOf, safeOriginalFileName, validateFileBuffer } from '@/lib/uploads/magic';
import { getImageSize } from '@/lib/imagesize';

export interface ActionState {
  ok: boolean;
  message?: string;
}

export const CONTENT_ROLES: AppRole[] = ['super_admin', 'admin', 'editor'];
export const MODERATION_ROLES: AppRole[] = ['super_admin', 'admin', 'moderator'];

export function nowIso(): string {
  return new Date().toISOString();
}

export function nowMs(): number {
  return Date.now();
}

export function sval(v: unknown, fallback = ''): string {
  return v === null || v === undefined ? fallback : String(v);
}

export function snullable(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v);
  return s === '' ? null : s;
}

export function firstParam(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? '') : (v ?? '');
}

export function cleanMsgText(s: string): string {
  return s.replace(/[<>]/g, '').slice(0, 240);
}

export function flashUrl(base: string, kind: 'status' | 'error', message: string): string {
  const cleanBase = base.split('?')[0];
  return `${cleanBase}?${kind}=${encodeURIComponent(cleanMsgText(message))}`;
}

/** Server Action form helper — flashes via URL query params (same visual pattern as legacy $_SESSION alerts). */
export function isRedirectError(err: unknown): boolean {
  return Boolean(
    err &&
      typeof err === 'object' &&
      'digest' in err &&
      String((err as { digest?: unknown }).digest ?? '').startsWith('NEXT_REDIRECT')
  );
}

/**
 * Wraps form action logic in permission-safe error handling. AuthGuardError -> its clean message.
 * Unexpected errors -> caller-supplied safe message (never raw Postgres/SQL strings).
 */
export async function runFormAction(
  fn: () => Promise<ActionState>,
  safeFallback = 'An error occurred. Please try again.'
): Promise<ActionState> {
  try {
    return await fn();
  } catch (err) {
    if (isRedirectError(err)) throw err;
    if (err instanceof AuthGuardError) return { ok: false, message: err.message };
    return { ok: false, message: safeFallback };
  }
}

/** Page guard: requires user (via `getUser()`) and role in list, redirecting unauthorized page visits to `/admin`. */
export async function requireAdminPage(...roles: AppRole[]): Promise<AuthContext> {
  if (roles.length === 0) {
    const ctx = await requireRole();
    return ctx;
  }
  try {
    return await requireRole(...roles);
  } catch (err) {
    if (err instanceof AuthGuardError) {
      redirect('/admin');
    }
    throw err;
  }
}

export const SOFT_DELETE_TABLES = [
  'projects',
  'project_updates',
  'news_articles',
  'press_releases',
  'council_meetings',
  'governor_visitations',
  'governors_gallery',
  'video_gallery',
  'ministries',
  'governor_routine_events',
  'weekly_recaps',
  'kano_info_sections',
  'governor_profile',
] as const;

export type SoftDeleteTable = (typeof SOFT_DELETE_TABLES)[number];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: string): boolean {
  return UUID_RE.test(v);
}

export function tableHasSoftDelete(table: string): boolean {
  return (SOFT_DELETE_TABLES as readonly string[]).includes(table);
}

/**
 * Finds one row by UUID `id` OR numeric `legacy_id` (matches `proxy.ts` `/admin/<m>/<legacy_id>` 301 targets).
 * Soft-deleted rows excluded for soft-delete tables.
 */
export async function findAdminRow<T = Record<string, unknown>>(
  supabase: SupabaseClient,
  table: string,
  param: string,
  select = '*'
): Promise<T | null> {
  try {
    let q = supabase.from(table).select(select);
    if (UUID_RE.test(param)) {
      q = q.eq('id', param);
    } else if (/^\d+$/.test(param)) {
      q = q.eq('legacy_id', Number(param));
    } else {
      return null;
    }
    if (tableHasSoftDelete(table)) {
      q = q.is('deleted_at', null);
    }
    const { data, error } = await q.limit(1).maybeSingle();
    if (error || !data) return null;
    return data as unknown as T;
  } catch {
    return null;
  }
}

export async function listAdminRows(
  supabase: SupabaseClient,
  table: string,
  select = '*',
  opts: { orderBy?: string; ascending?: boolean; softDeleteOnly?: boolean; limit?: number } = {}
): Promise<Record<string, unknown>[]> {
  try {
    const { orderBy = 'created_at', ascending = false, softDeleteOnly = true, limit = 5000 } = opts;
    let q = supabase.from(table).select(select);
    if (softDeleteOnly && tableHasSoftDelete(table)) {
      q = q.is('deleted_at', null);
    }
    const { data, error } = await q.order(orderBy, { ascending, nullsFirst: false }).limit(limit);
    if (error || !data) return [];
    return data as unknown as Record<string, unknown>[];
  } catch {
    return [];
  }
}

/** Globally unique slug against ALL rows in table (slug column is UNIQUE NOT NULL even on soft-deleted rows). */
export async function ensureUniqueSlug(
  supabase: SupabaseClient,
  table: SoftDeleteTable | 'ministries',
  text: string,
  excludeUuid?: string
): Promise<string> {
  const base = slugify(text);
  let candidate = base;
  for (let n = 2; n <= 80; n++) {
    try {
      let q = supabase.from(table).select('id').eq('slug', candidate);
      if (excludeUuid && UUID_RE.test(excludeUuid)) q = q.neq('id', excludeUuid);
      const { data, error } = await q.limit(1);
      if (error || !data || data.length === 0) return candidate;
    } catch {
      return candidate;
    }
    candidate = `${base}-${n}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

export function revalidateMany(paths: string[]): void {
  for (const p of new Set(paths)) {
    try {
      revalidatePath(p);
    } catch {
      // Revalidation must never crash an action after a successful DB write
    }
  }
}

export async function writeAudit(
  ctx: AuthContext,
  action: string,
  entityType: string,
  entityId: string | null | undefined,
  summary: string,
  meta?: Record<string, unknown>
): Promise<void> {
  try {
    await ctx.supabase
      .from('audit_logs')
      .insert({
        actor_user_id: ctx.user.id,
        action,
        entity_type: entityType,
        entity_id: entityId ? String(entityId) : null,
        summary: summary.slice(0, 500),
        metadata: meta ? { role: ctx.role, ...meta } : { role: ctx.role },
      });
  } catch {
    // Audit logging is best-effort; RLS allows self-inserts (`actor_user_id = auth.uid()`)
  }
}

export type ImageUploadOk = {
  ok: true;
  publicUrl: string;
  storagePath: string;
  bucket: 'archive-media';
  sha256: string;
  mimeType: string;
  byteSize: number;
  width: number | null;
  height: number | null;
};
export type PdfUploadOk = {
  ok: true;
  publicUrl: string;
  storagePath: string;
  filename: string;
  mimeType: string;
  sha256: string;
  byteSize: number;
};

/**
 * Uploads an image to `archive-media` via user-session client (`ctx.supabase.storage` — staff RLS allows super_admin/admin/editor).
 * Enforces extension + MIME + magic bytes + 10MB cap + SHA-256 dedupe via `media_assets` and real pixel dimensions.
 */
export async function uploadImageAsset(
  ctx: AuthContext,
  file: File,
  folder: string
): Promise<ImageUploadOk | { ok: false; error: string }> {
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateFileBuffer(buf, {
    originalName: file.name,
    declaredMime: file.type,
    expectedKind: 'media',
    maxSizeMb: 10,
  });
  if (!v.ok) return { ok: false, error: v.error };
  const dims = getImageSize(buf);

  // Reuse already-recorded identical SHA-256 asset when public URL exists
  try {
    const { data: existing } = await ctx.supabase
      .from('media_assets')
      .select('public_url, storage_path, width, height')
      .eq('sha256_checksum', v.sha256)
      .eq('storage_bucket', 'archive-media')
      .not('public_url', 'is', null)
      .limit(1);
    if (existing && existing[0]?.public_url) {
      const row = existing[0] as Record<string, unknown>;
      return {
        ok: true,
        publicUrl: String(row.public_url),
        storagePath: String(row.storage_path ?? ''),
        bucket: 'archive-media',
        sha256: v.sha256,
        mimeType: v.contentType,
        byteSize: v.byteSize,
        width: typeof row.width === 'number' ? row.width : (dims?.width ?? null),
        height: typeof row.height === 'number' ? row.height : (dims?.height ?? null),
      };
    }
  } catch {
    // Continue to upload directly
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || 'library';
  const key = `${safeFolder}/${v.sha256.slice(0, 32)}.${v.ext}`;

  const { error: upErr } = await ctx.supabase.storage.from('archive-media').upload(key, buf, {
    contentType: v.contentType,
    cacheControl: '31536000',
    upsert: true,
  });
  if (upErr) {
    return { ok: false, error: 'Failed to upload image to storage.' };
  }

  const { data: pub } = ctx.supabase.storage.from('archive-media').getPublicUrl(key);
  const publicUrl = pub.publicUrl;

  try {
    await ctx.supabase.from('media_assets').insert({
      original_filename: safeOriginalFileName(file.name),
      storage_bucket: 'archive-media',
      storage_path: key,
      public_url: publicUrl,
      mime_type: v.contentType,
      byte_size: v.byteSize,
      sha256_checksum: v.sha256,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      is_public: true,
      uploaded_by: ctx.profile ? ctx.user.id : null,
      created_by: ctx.profile ? ctx.user.id : null,
    });
  } catch {
    // Media row insert is best-effort when bucket object already stored
  }

  return {
    ok: true,
    publicUrl,
    storagePath: key,
    bucket: 'archive-media',
    sha256: v.sha256,
    mimeType: v.contentType,
    byteSize: v.byteSize,
    width: dims?.width ?? null,
    height: dims?.height ?? null,
  };
}

/** Uploads a PDF only (for council_meetings & press_releases PDF fields) to `archive-documents` (25MB cap, `%PDF-` magic check). */
export async function uploadPdfAsset(
  ctx: AuthContext,
  file: File,
  folder: string
): Promise<PdfUploadOk | { ok: false; error: string }> {
  if (extensionOf(file.name) !== 'pdf') {
    return { ok: false, error: 'Invalid file type. Allowed types are: pdf' };
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const v = validateFileBuffer(buf, {
    originalName: file.name,
    declaredMime: file.type || 'application/pdf',
    expectedKind: 'document',
    maxSizeMb: 25,
  });
  if (!v.ok || v.ext !== 'pdf') {
    return { ok: false, error: v.ok ? 'Invalid file type. Allowed types are: pdf' : v.error };
  }

  try {
    const { data: existing } = await ctx.supabase
      .from('media_assets')
      .select('public_url, storage_path, original_filename')
      .eq('sha256_checksum', v.sha256)
      .eq('storage_bucket', 'archive-documents')
      .not('public_url', 'is', null)
      .limit(1);
    if (existing && existing[0]?.public_url && existing[0]?.storage_path) {
      const row = existing[0] as Record<string, unknown>;
      return {
        ok: true,
        publicUrl: String(row.public_url),
        storagePath: String(row.storage_path),
        filename: cleanDownloadFilename(file.name),
        mimeType: 'application/pdf',
        sha256: v.sha256,
        byteSize: v.byteSize,
      };
    }
  } catch {
    // Continue to upload
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '') || 'pdfs';
  const key = `${safeFolder}/${v.sha256.slice(0, 32)}.pdf`;
  const { error: upErr } = await ctx.supabase.storage.from('archive-documents').upload(key, buf, {
    contentType: 'application/pdf',
    cacheControl: '31536000',
    upsert: true,
  });
  if (upErr) {
    return { ok: false, error: 'Failed to upload PDF to storage.' };
  }
  const { data: pub } = ctx.supabase.storage.from('archive-documents').getPublicUrl(key);
  const publicUrl = pub.publicUrl;

  try {
    await ctx.supabase.from('media_assets').insert({
      original_filename: cleanDownloadFilename(file.name),
      storage_bucket: 'archive-documents',
      storage_path: key,
      public_url: publicUrl,
      mime_type: 'application/pdf',
      byte_size: v.byteSize,
      sha256_checksum: v.sha256,
      is_public: true,
      uploaded_by: ctx.profile ? ctx.user.id : null,
      created_by: ctx.profile ? ctx.user.id : null,
    });
  } catch {
    // Best-effort media_assets record
  }

  return {
    ok: true,
    publicUrl,
    storagePath: key,
    filename: cleanDownloadFilename(file.name),
    mimeType: 'application/pdf',
    sha256: v.sha256,
    byteSize: v.byteSize,
  };
}

export function cleanDownloadFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || 'document.pdf';
  const clean = base.replace(/["\r\n<>]/g, '').replace(/[^\x20-\x7E]/g, '_').trim();
  return (clean.endsWith('.pdf') ? clean : `${clean}.pdf`).slice(0, 180);
}

export function getUploadedFile(formData: FormData, field: string): File | null {
  const f = formData.get(field);
  if (f && typeof f === 'object' && 'size' in f && typeof (f as File).arrayBuffer === 'function') {
    const file = f as File;
    if (file.size > 0) return file;
  }
  return null;
}

export function getUploadedFiles(formData: FormData, field: string): File[] {
  const raw = [...formData.getAll(field), ...formData.getAll(`${field}[]`)];
  return raw
    .filter((item): item is File => Boolean(item && typeof item === 'object' && 'size' in item && typeof (item as File).arrayBuffer === 'function'))
    .filter((f) => f.size > 0);
}

/** Uploads an image field if a non-empty file was selected; returns its verified public URL or null. */
export async function uploadSingleImageIfProvided(
  ctx: AuthContext,
  formData: FormData,
  field: string,
  folder: string
): Promise<{ url: string | null; error?: string }> {
  const file = getUploadedFile(formData, field);
  if (!file) return { url: null };
  const res = await uploadImageAsset(ctx, file, folder);
  if (!res.ok) return { url: null, error: res.error };
  return { url: res.publicUrl };
}

/** Uploads `pdf_path` file if present to `archive-documents` and returns verified metadata. */
export async function uploadPdfIfProvided(
  ctx: AuthContext,
  formData: FormData,
  folder: string
): Promise<{ pdf: PdfUploadOk | null; error?: string }> {
  const file = getUploadedFile(formData, 'pdf_path');
  if (!file) return { pdf: null };
  const res = await uploadPdfAsset(ctx, file, folder);
  if (!res.ok) return { pdf: null, error: res.error };
  return { pdf: res };
}

/** Uploads all gallery image files to `folder` in `archive-media`; stops and reports on first failure. */
export async function uploadGalleryImages(
  ctx: AuthContext,
  files: File[],
  folder: string
): Promise<{ urls: string[]; error?: string }> {
  const urls: string[] = [];
  for (const f of files) {
    const res = await uploadImageAsset(ctx, f, folder);
    if (!res.ok) return { urls, error: res.error };
    urls.push(res.publicUrl);
  }
  return { urls };
}

/** Preserves legacy gallery strings verbatim unless explicitly removed; appends newly uploaded verified URLs. */
export function mergeGalleryJson(existingRaw: unknown, newUrls: string[], removeExisting: boolean): string {
  const kept = removeExisting ? [] : parseJsonStringArray(typeof existingRaw === 'string' ? existingRaw : '');
  const next = [...kept];
  for (const u of newUrls) {
    if (u && !next.includes(u)) next.push(u);
  }
  return JSON.stringify(next);
}

export async function softDeleteGeneric(
  table: SoftDeleteTable,
  idParam: string,
  adminListPath: string,
  publicPaths: string[],
  successMsg: string,
  entityLabel: string
): Promise<ActionState> {
  const ctx = await requireRole('super_admin', 'admin', 'editor');
  const row = await findAdminRow(ctx.supabase, table, idParam, 'id, title, content_status, deleted_at');
  if (!row) {
    return { ok: false, message: 'Invalid ID.' };
  }
  const rowId = String(row.id);
  const deletedAt = new Date().toISOString();
  const { error } = await ctx.supabase
    .from(table)
    .update({ deleted_at: deletedAt, updated_by: ctx.profile ? ctx.user.id : null })
    .eq('id', rowId);
  if (error) {
    return { ok: false, message: 'An error occurred. Please try again.' };
  }
  await writeAudit(ctx, 'soft_delete', table, rowId, `Deleted ${entityLabel}: ${sval(row.title, rowId)}`, {
    before: { title: sval(row.title), content_status: sval(row.content_status), deleted_at: null },
    after: { title: sval(row.title), content_status: sval(row.content_status), deleted_at: deletedAt },
  });
  revalidateMany([adminListPath, ...publicPaths, '/sitemap.xml']);
  return { ok: true, message: successMsg };
}

/** Soft-delete form action for `<form action={...}>` with optional `redirect_to` flash redirect on list. */
export function makeSoftDeleteFormHandler(
  table: SoftDeleteTable,
  adminListPath: string,
  publicPaths: string[],
  successMsg: string,
  entityLabel: string
): (formData: FormData) => Promise<void> {
  return async function (formData: FormData): Promise<void> {
    const id = String(formData.get('id') ?? '');
    const res = await softDeleteGeneric(table, id, adminListPath, publicPaths, successMsg, entityLabel);
    revalidateMany([adminListPath, ...publicPaths]);
    if (res.ok) {
      redirect(flashUrl(adminListPath, 'status', res.message || successMsg));
    } else {
      redirect(flashUrl(adminListPath, 'error', res.message || 'An error occurred. Please try again.'));
    }
  };
}
