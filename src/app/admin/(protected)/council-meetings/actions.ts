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
  uploadGalleryImages,
  getUploadedFiles,
  findAdminRow,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr, dateOrNull } from '@/lib/admin/crud-helpers';
import { mergeGalleryJson } from '@/lib/admin/server-helpers';

const LIST_PATH = '/admin/council-meetings';
const _softDeleteMeeting = makeSoftDeleteFormHandler(
  'council_meetings',
  LIST_PATH,
  ['/council-meetings'],
  SUCCESS_MESSAGES.meetingDeleted,
  'Meeting'
);

export async function deleteMeetingAction(fd: FormData): Promise<void> {
  return _softDeleteMeeting(fd);
}

async function buildMeetingFields(
  ctx: Awaited<ReturnType<typeof requireRole>>,
  fd: FormData,
  isCreate: boolean,
  existing: Record<string, unknown> | null
): Promise<{ values: Record<string, unknown> } | { error: string }> {
  const title = txt(fd, 'title');
  const date = dateOrNull(fd, 'date');
  if (!title || !date) {
    return { error: 'Title and Date are required.' };
  }

  const feat = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'council');
  if (feat.error) return { error: feat.error };

  const pdfUp = await uploadPdfIfProvided(ctx, fd, 'council/pdfs');
  if (pdfUp.error) return { error: pdfUp.error };

  const galUp = await uploadGalleryImages(ctx, getUploadedFiles(fd, 'gallery'), 'council/gallery');
  if (galUp.error) return { error: galUp.error };

  const slug = isCreate
    ? await ensureUniqueSlug(ctx.supabase, 'council_meetings', title)
    : sval(existing?.slug) || (await ensureUniqueSlug(ctx.supabase, 'council_meetings', title));

  const values: Record<string, unknown> = {
    title,
    slug,
    description: optStr(fd, 'description'),
    date,
    video: txt(fd, 'video') || null,
    featured_image: feat.url ?? (existing ? sval(existing.featured_image) || null : null),
    gallery: mergeGalleryJson(isCreate ? '[]' : existing?.gallery, galUp.urls, false),
    content_status: isCreate ? 'published' : (existing?.content_status ?? 'published'),
    deleted_at: null,
    updated_by: ctx.profile ? ctx.user.id : null,
  };

  if (pdfUp.pdf) {
    values.pdf_path = pdfUp.pdf.publicUrl;
    values.pdf_storage_path = pdfUp.pdf.storagePath;
    values.pdf_filename = pdfUp.pdf.filename;
    values.pdf_mime_type = 'application/pdf';
    values.pdf_byte_size = pdfUp.pdf.byteSize;
    values.sha256_checksum = pdfUp.pdf.sha256;
  }

  if (isCreate) values.created_by = ctx.profile ? ctx.user.id : null;
  return { values };
}

export async function createMeetingAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const built = await buildMeetingFields(ctx, fd, true, null);
    if ('error' in built) return { ok: false, message: built.error };
    const { data, error } = await ctx.supabase.from('council_meetings').insert(built.values as never).select('id, slug').single();
    if (error || !data) return { ok: false, message: 'An error occurred. Please try again.' };
    const row = data as unknown as { id: string; slug: string };
    await writeAudit(ctx, 'create', 'council_meetings', row.id, `Created council meeting: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/council-meetings', `/council-meetings/${row.slug}`]);
    return { ok: true, message: SUCCESS_MESSAGES.meetingCreated };
  }, 'Error creating meeting.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/council-meetings/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateMeetingAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/council-meetings/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'council_meetings', idParam);
    if (!existing) return { ok: false, message: 'Council meeting not found.' };
    const built = await buildMeetingFields(ctx, fd, false, existing);
    if ('error' in built) return { ok: false, message: built.error };
    const { error } = await ctx.supabase.from('council_meetings').update(built.values as never).eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    const slug = sval(existing.slug);
    await writeAudit(ctx, 'update', 'council_meetings', String(existing.id), `Updated council meeting: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/council-meetings', slug ? `/council-meetings/${slug}` : '/council-meetings']);
    return { ok: true, message: SUCCESS_MESSAGES.meetingUpdated };
  }, 'Error updating meeting.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
