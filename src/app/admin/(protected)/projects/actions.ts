'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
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
  findAdminRow,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { PROJECT_STATUS_OPTIONS, getLegacyStatusClass, SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr, richHtml, dateOrNull, getStrArrayPreserveOrder } from '@/lib/admin/crud-helpers';
import { parseJsonStringArray } from '@/lib/text';

const LIST_PATH = '/admin/projects';
const _softDeleteProject = makeSoftDeleteFormHandler(
  'projects',
  LIST_PATH,
  ['/projects'],
  SUCCESS_MESSAGES.projectDeleted,
  'Project'
);

export async function deleteProjectAction(fd: FormData): Promise<void> {
  return _softDeleteProject(fd);
}

const projectSchema = z.object({
  title: z.string().min(1).max(255),
  ministry: z.string().min(1).max(255),
  category: z.string().min(1).max(100),
});

function milestonesJsonFromForm(fd: FormData): string {
  const titles = getStrArrayPreserveOrder(fd, 'milestone_title');
  const dates = getStrArrayPreserveOrder(fd, 'milestone_date');
  const descs = getStrArrayPreserveOrder(fd, 'milestone_description');
  const out: { title: string; date: string; description: string }[] = [];
  const len = Math.max(titles.length, dates.length, descs.length);
  for (let i = 0; i < len; i++) {
    const t = (titles[i] ?? '').trim();
    if (!t) continue;
    out.push({
      title: t,
      date: (dates[i] ?? '').trim(),
      description: (descs[i] ?? '').trim(),
    });
  }
  return JSON.stringify(out);
}

async function buildProjectFields(
  ctx: Awaited<ReturnType<typeof requireRole>>,
  fd: FormData,
  isCreate: boolean,
  existing: Record<string, unknown> | null
): Promise<{ values: Record<string, unknown> } | { error: string }> {
  const parsed = projectSchema.safeParse({
    title: txt(fd, 'title'),
    ministry: txt(fd, 'ministry'),
    category: txt(fd, 'category'),
  });
  if (!parsed.success) {
    return { error: 'Title, Ministry, and Category are required fields.' };
  }

  const rawStatus = txt(fd, 'status') || 'Not Started';
  const allowedStatuses: string[] = [...PROJECT_STATUS_OPTIONS, 'Ongoing'];
  const status = allowedStatuses.includes(rawStatus) ? rawStatus : 'Not Started';
  const rawProgress = Number(txt(fd, 'progress') || '0');
  const progress = Number.isFinite(rawProgress) ? Math.min(100, Math.max(0, Math.round(rawProgress))) : 0;

  const feat = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'projects');
  if (feat.error) return { error: feat.error };

  const galleryUpload = await uploadGalleryImages(ctx, getUploadedFiles(fd, 'gallery'), 'projects/gallery');
  if (galleryUpload.error) return { error: galleryUpload.error };

  let galleryStr = isCreate ? JSON.stringify(galleryUpload.urls) : sval(existing?.gallery, '[]');
  if (!isCreate && galleryUpload.urls.length > 0) {
    const prev = parseJsonStringArray(galleryStr);
    for (const u of galleryUpload.urls) if (!prev.includes(u)) prev.push(u);
    galleryStr = JSON.stringify(prev);
  }

  const imageUrl = feat.url ?? (existing ? sval(existing.image) || null : null);
  const video = txt(fd, 'video_url');
  const slug = isCreate
    ? await ensureUniqueSlug(ctx.supabase, 'projects', parsed.data.title)
    : sval(existing?.slug) || (await ensureUniqueSlug(ctx.supabase, 'projects', parsed.data.title));

  const values: Record<string, unknown> = {
    title: parsed.data.title,
    lead: optStr(fd, 'lead'),
    overview: richHtml(fd, 'overview'),
    ministry: parsed.data.ministry,
    category: parsed.data.category,
    status,
    status_class: getLegacyStatusClass(status),
    progress,
    start_date: dateOrNull(fd, 'start_date'),
    completion_date: dateOrNull(fd, 'completion_date'),
    image: imageUrl,
    gallery: galleryStr,
    video: video || null,
    map_embed: optStr(fd, 'map_embed'),
    milestones: milestonesJsonFromForm(fd),
    slug,
    content_status: isCreate ? 'published' : (existing?.content_status ?? 'published'),
    deleted_at: null,
    updated_by: ctx.profile ? ctx.user.id : null,
  };
  if (isCreate) values.created_by = ctx.profile ? ctx.user.id : null;
  return { values };
}

export async function createProjectAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const built = await buildProjectFields(ctx, fd, true, null);
    if ('error' in built) return { ok: false, message: built.error };
    const { data, error } = await ctx.supabase.from('projects').insert(built.values as never).select('id, slug').single();
    if (error || !data) return { ok: false, message: 'An error occurred. Please try again.' };
    const row = data as unknown as { id: string; slug: string };
    await writeAudit(ctx, 'create', 'projects', row.id, `Created project: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/projects', `/projects/${row.slug}`]);
    return { ok: true, message: SUCCESS_MESSAGES.projectCreated };
  }, 'Error adding project.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/projects/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateProjectAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/projects/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'projects', idParam);
    if (!existing) return { ok: false, message: 'Project not found.' };
    const built = await buildProjectFields(ctx, fd, false, existing);
    if ('error' in built) return { ok: false, message: built.error };
    const { error } = await ctx.supabase.from('projects').update(built.values as never).eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    const slug = sval(existing.slug);
    await writeAudit(ctx, 'update', 'projects', String(existing.id), `Updated project: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/projects', slug ? `/projects/${slug}` : '/projects']);
    return { ok: true, message: SUCCESS_MESSAGES.projectUpdated };
  }, 'Error updating project.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
