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
  findAdminRow,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr, getStrArrayPreserveOrder } from '@/lib/admin/crud-helpers';

const LIST_PATH = '/admin/video-gallery';
const _softDeleteVideo = makeSoftDeleteFormHandler(
  'video_gallery',
  LIST_PATH,
  ['/video-gallery'],
  SUCCESS_MESSAGES.videoDeleted,
  'Video'
);

export async function deleteVideoAction(fd: FormData): Promise<void> {
  return _softDeleteVideo(fd);
}

function isHttpUrl(s: string): boolean {
  if (!s || s.length > 2048) return false;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function createVideoItemsAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const urls = getStrArrayPreserveOrder(fd, 'video_urls');
    const titles = getStrArrayPreserveOrder(fd, 'titles');
    const descs = getStrArrayPreserveOrder(fd, 'descriptions');
    const thumbs = getStrArrayPreserveOrder(fd, 'thumbnails');

    const items: { title: string; description: string | null; video_url: string; thumbnail_url: string | null }[] = [];
    for (let i = 0; i < urls.length; i++) {
      const u = (urls[i] ?? '').trim();
      const t = (titles[i] ?? '').trim();
      const th = (thumbs[i] ?? '').trim();
      if (!u && !t) continue;
      if (!u) {
        return { ok: false, message: 'Please enter at least one video URL.' };
      }
      if (!isHttpUrl(u)) {
        return { ok: false, message: 'Invalid URL. Please enter a valid http:// or https:// video URL.' };
      }
      if (!t) {
        return { ok: false, message: 'Title is required.' };
      }
      if (th && !isHttpUrl(th)) {
        return { ok: false, message: 'Invalid Thumbnail URL. Please enter a valid http:// or https:// URL.' };
      }
      items.push({
        title: t,
        description: (descs[i] ?? '').trim() || null,
        video_url: u,
        thumbnail_url: th || null,
      });
    }

    if (items.length === 0) {
      return { ok: false, message: 'Please enter at least one video URL.' };
    }

    for (const it of items) {
      const slug = await ensureUniqueSlug(ctx.supabase, 'video_gallery', it.title);
      const { error } = await ctx.supabase.from('video_gallery').insert({
        title: it.title,
        slug,
        description: it.description,
        video_url: it.video_url,
        video_path: null,
        thumbnail_url: it.thumbnail_url,
        content_status: 'published',
        deleted_at: null,
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never);
      if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    }

    await writeAudit(ctx, 'create', 'video_gallery', null, `Added ${items.length} video item(s)`);
    revalidateMany([LIST_PATH, '/video-gallery']);
    return { ok: true, message: SUCCESS_MESSAGES.videoUploaded };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/video-gallery/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateVideoAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/video-gallery/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'video_gallery', idParam);
    if (!existing) return { ok: false, message: 'Video not found.' };

    const title = txt(fd, 'title');
    if (!title) return { ok: false, message: 'Title is required.' };
    const videoUrl = txt(fd, 'video_url');
    if (!videoUrl) return { ok: false, message: 'Video URL is required.' };
    if (!isHttpUrl(videoUrl)) {
      return { ok: false, message: 'Invalid URL. Please enter a valid http:// or https:// video URL.' };
    }
    const thumb = txt(fd, 'thumbnail_url');
    if (thumb && !isHttpUrl(thumb)) {
      return { ok: false, message: 'Invalid Thumbnail URL. Please enter a valid http:// or https:// URL.' };
    }

    // Preserve legacy `video_path` untouched unless changed via supported media flows; update fields from `edit-video.php`
    const { error } = await ctx.supabase
      .from('video_gallery')
      .update({
        title,
        description: optStr(fd, 'description'),
        video_url: videoUrl,
        thumbnail_url: thumb || null,
        deleted_at: null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };

    await writeAudit(ctx, 'update', 'video_gallery', String(existing.id), `Updated video: ${title}`);
    revalidateMany([LIST_PATH, '/video-gallery']);
    return { ok: true, message: 'Video updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
