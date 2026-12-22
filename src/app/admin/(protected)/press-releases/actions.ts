'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import {
  CONTENT_ROLES,
  flashUrl,
  runFormAction,
  makeSoftDeleteFormHandler,
  ensureUniqueSlug,
  revalidateMany,
  writeAudit,
  uploadSingleImageIfProvided,
  uploadPdfIfProvided,
  findAdminRow,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, richHtml, dateOrNull } from '@/lib/admin/crud-helpers';

const LIST_PATH = '/admin/press-releases';
const _softDeletePress = makeSoftDeleteFormHandler(
  'press_releases',
  LIST_PATH,
  ['/press-releases'],
  SUCCESS_MESSAGES.pressDeleted,
  'Press release'
);

export async function deletePressReleaseAction(fd: FormData): Promise<void> {
  return _softDeletePress(fd);
}

async function buildPressFields(
  ctx: Awaited<ReturnType<typeof requireRole>>,
  fd: FormData,
  isCreate: boolean,
  existing: Record<string, unknown> | null
): Promise<{ values: Record<string, unknown> } | { error: string }> {
  const title = txt(fd, 'title');
  const releaseDate = dateOrNull(fd, 'release_date');
  if (!title || !releaseDate) {
    return { error: 'Title and Release Date are required.' };
  }

  const feat = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'press');
  if (feat.error) return { error: feat.error };

  const pdfUp = await uploadPdfIfProvided(ctx, fd, 'press-releases/pdfs');
  if (pdfUp.error) return { error: pdfUp.error };

  const slug = isCreate
    ? await ensureUniqueSlug(ctx.supabase, 'press_releases', title)
    : sval(existing?.slug) || (await ensureUniqueSlug(ctx.supabase, 'press_releases', title));

  const values: Record<string, unknown> = {
    title,
    slug,
    content: richHtml(fd, 'content'),
    release_date: releaseDate,
    featured_image: feat.url ?? (existing ? sval(existing.featured_image) || null : null),
    content_status: isCreate ? 'published' : (existing?.content_status ?? 'published'),
    deleted_at: null,
    updated_by: ctx.profile ? ctx.user.id : null,
  };

  if (pdfUp.pdf) {
    values.pdf_path = pdfUp.pdf.publicUrl;
    values.pdf_storage_path = pdfUp.pdf.storagePath;
    values.pdf_filename = pdfUp.pdf.filename;
    values.pdf_mime_type = 'application/pdf';
    values.sha256_checksum = pdfUp.pdf.sha256;
  }

  if (isCreate) values.created_by = ctx.profile ? ctx.user.id : null;
  return { values };
}

export async function createPressReleaseAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const built = await buildPressFields(ctx, fd, true, null);
    if ('error' in built) return { ok: false, message: built.error };
    const { data, error } = await ctx.supabase.from('press_releases').insert(built.values as never).select('id, slug').single();
    if (error || !data) return { ok: false, message: 'An error occurred. Please try again.' };
    const row = data as unknown as { id: string; slug: string };
    await writeAudit(ctx, 'create', 'press_releases', row.id, `Created press release: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/press-releases', `/press-releases/${row.slug}`]);
    return { ok: true, message: SUCCESS_MESSAGES.pressCreated };
  }, 'Error creating press release.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/press-releases/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updatePressReleaseAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/press-releases/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'press_releases', idParam);
    if (!existing) return { ok: false, message: 'Press release not found.' };
    const built = await buildPressFields(ctx, fd, false, existing);
    if ('error' in built) return { ok: false, message: built.error };
    const { error } = await ctx.supabase.from('press_releases').update(built.values as never).eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    const slug = sval(existing.slug);
    await writeAudit(ctx, 'update', 'press_releases', String(existing.id), `Updated press release: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/press-releases', slug ? `/press-releases/${slug}` : '/press-releases']);
    return { ok: true, message: SUCCESS_MESSAGES.pressUpdated };
  }, 'Error updating press release.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
