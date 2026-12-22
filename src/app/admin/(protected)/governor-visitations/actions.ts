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
  uploadGalleryImages,
  getUploadedFiles,
  mergeGalleryJson,
  findAdminRow,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, richHtml, dateOrNull } from '@/lib/admin/crud-helpers';

const LIST_PATH = '/admin/governor-visitations';
const _softDeleteVisitation = makeSoftDeleteFormHandler(
  'governor_visitations',
  LIST_PATH,
  ['/governor-visitations'],
  SUCCESS_MESSAGES.visitationDeleted,
  'Visitation'
);

export async function deleteVisitationAction(fd: FormData): Promise<void> {
  return _softDeleteVisitation(fd);
}

async function buildVisitationFields(
  ctx: Awaited<ReturnType<typeof requireRole>>,
  fd: FormData,
  isCreate: boolean,
  existing: Record<string, unknown> | null
): Promise<{ values: Record<string, unknown> } | { error: string }> {
  const title = txt(fd, 'title');
  const visitationDate = dateOrNull(fd, 'visitation_date');
  if (!title || !visitationDate) {
    return { error: 'Title and Visitation Date are required.' };
  }

  const feat = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'visitations');
  if (feat.error) return { error: feat.error };

  const galUp = await uploadGalleryImages(ctx, getUploadedFiles(fd, 'gallery'), 'visitations/gallery');
  if (galUp.error) return { error: galUp.error };

  const slug = isCreate
    ? await ensureUniqueSlug(ctx.supabase, 'governor_visitations', title)
    : sval(existing?.slug) || (await ensureUniqueSlug(ctx.supabase, 'governor_visitations', title));

  const values: Record<string, unknown> = {
    title,
    slug,
    description: richHtml(fd, 'description'),
    visitation_date: visitationDate,
    location: txt(fd, 'location') || null,
    featured_image: feat.url ?? (existing ? sval(existing.featured_image) || null : null),
    video_url: txt(fd, 'video_url') || null,
    gallery: mergeGalleryJson(isCreate ? '[]' : existing?.gallery, galUp.urls, false),
    content_status: isCreate ? 'published' : (existing?.content_status ?? 'published'),
    deleted_at: null,
    updated_by: ctx.profile ? ctx.user.id : null,
  };
  if (isCreate) values.created_by = ctx.profile ? ctx.user.id : null;
  return { values };
}

export async function createVisitationAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const built = await buildVisitationFields(ctx, fd, true, null);
    if ('error' in built) return { ok: false, message: built.error };
    const { data, error } = await ctx.supabase.from('governor_visitations').insert(built.values as never).select('id, slug').single();
    if (error || !data) return { ok: false, message: 'An error occurred. Please try again.' };
    const row = data as unknown as { id: string; slug: string };
    await writeAudit(ctx, 'create', 'governor_visitations', row.id, `Added visitation: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/governor-visitations', `/governor-visitations/${row.slug}`, '/weekly-recap']);
    return { ok: true, message: SUCCESS_MESSAGES.visitationAdded };
  }, 'Error adding visitation.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/governor-visitations/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateVisitationAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/governor-visitations/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'governor_visitations', idParam);
    if (!existing) return { ok: false, message: 'Visitation not found.' };
    const built = await buildVisitationFields(ctx, fd, false, existing);
    if ('error' in built) return { ok: false, message: built.error };
    const { error } = await ctx.supabase.from('governor_visitations').update(built.values as never).eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    const slug = sval(existing.slug);
    await writeAudit(ctx, 'update', 'governor_visitations', String(existing.id), `Updated visitation: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/governor-visitations', slug ? `/governor-visitations/${slug}` : '/governor-visitations', '/weekly-recap']);
    return { ok: true, message: SUCCESS_MESSAGES.visitationUpdated };
  }, 'Error updating visitation.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
