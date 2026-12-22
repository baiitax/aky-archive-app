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
  uploadImageAsset,
  uploadSingleImageIfProvided,
  findAdminRow,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr } from '@/lib/admin/crud-helpers';

const LIST_PATH = '/admin/governors-gallery';
const _softDeleteGallery = makeSoftDeleteFormHandler(
  'governors_gallery',
  LIST_PATH,
  ['/governors-gallery'],
  SUCCESS_MESSAGES.galleryImageDeleted,
  'Gallery image'
);

export async function deleteGalleryItemAction(fd: FormData): Promise<void> {
  return _softDeleteGallery(fd);
}

function filenameStem(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() || '';
  const dot = base.lastIndexOf('.');
  const stem = dot > 0 ? base.slice(0, dot) : base;
  return stem.trim();
}

export async function uploadGalleryItemsAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);

    // Pair uploads with titles[i] / descriptions[i] by ORIGINAL multipart index (never shift indices after filtering empty slots)
    const rawImages = fd.getAll('images');
    const rawEntries = rawImages.length > 0 ? rawImages : fd.getAll('images[]');

    const workItems: { file: File; title: string; description: string }[] = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const entry = rawEntries[i];
      if (!(entry instanceof File) || entry.size === 0) continue;
      const tRaw = fd.get(`titles[${i}]`);
      const dRaw = fd.get(`descriptions[${i}]`);
      const title = (typeof tRaw === 'string' ? tRaw.trim() : '') || filenameStem(entry.name);
      workItems.push({
        file: entry,
        title,
        description: typeof dRaw === 'string' ? dRaw.trim() : '',
      });
    }

    if (workItems.length === 0) {
      return { ok: false, message: 'No images were uploaded.' };
    }

    let successCount = 0;
    for (const item of workItems) {
      const up = await uploadImageAsset(ctx, item.file, 'gallery');
      if (!up.ok) {
        if (successCount > 0) {
          revalidateMany([LIST_PATH, '/governors-gallery']);
          return { ok: true, message: `${successCount} image(s) uploaded successfully.` };
        }
        return { ok: false, message: up.error };
      }

      const slug = await ensureUniqueSlug(ctx.supabase, 'governors_gallery', item.title);
      const { error } = await ctx.supabase.from('governors_gallery').insert({
        title: item.title,
        description: item.description || null,
        image_path: up.publicUrl,
        slug,
        content_status: 'published',
        deleted_at: null,
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never);
      if (error) {
        if (successCount > 0) {
          revalidateMany([LIST_PATH, '/governors-gallery']);
          return { ok: true, message: `${successCount} image(s) uploaded successfully.` };
        }
        return { ok: false, message: 'An error occurred. Please try again.' };
      }
      successCount++;
      await writeAudit(ctx, 'create', 'governors_gallery', null, `Uploaded gallery image: ${item.title}`);
    }

    revalidateMany([LIST_PATH, '/governors-gallery', '/sitemap.xml']);
    return { ok: true, message: `${successCount} image(s) uploaded successfully.` };
  }, 'No images were successfully uploaded. Please check file types and sizes.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/governors-gallery/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateGalleryItemAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/governors-gallery/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'governors_gallery', idParam);
    const title = txt(fd, 'title');
    if (!existing || !title) {
      return { ok: false, message: 'Invalid ID or title.' };
    }
    const imgUp = await uploadSingleImageIfProvided(ctx, fd, 'image', 'gallery');
    if (imgUp.error) return { ok: false, message: imgUp.error };

    const imagePath = imgUp.url || sval(existing.image_path);
    const { error } = await ctx.supabase
      .from('governors_gallery')
      .update({
        title,
        description: optStr(fd, 'description'),
        image_path: imagePath,
        deleted_at: null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };

    await writeAudit(ctx, 'update', 'governors_gallery', String(existing.id), `Updated gallery item: ${title}`);
    revalidateMany([LIST_PATH, '/governors-gallery']);
    return { ok: true, message: SUCCESS_MESSAGES.galleryItemUpdated };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
