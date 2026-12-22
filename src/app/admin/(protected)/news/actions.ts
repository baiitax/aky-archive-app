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
  findAdminRow,
  sval,
  nowIso,
  isUuid,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { NEWS_STATUS_OPTIONS, SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr, richHtml, datetimeLocalToIso } from '@/lib/admin/crud-helpers';

const LIST_PATH = '/admin/news';
const _softDeleteNews = makeSoftDeleteFormHandler(
  'news_articles',
  LIST_PATH,
  ['/news'],
  SUCCESS_MESSAGES.articleDeleted,
  'Article'
);

export async function deleteArticleAction(fd: FormData): Promise<void> {
  return _softDeleteNews(fd);
}

async function buildNewsFields(
  ctx: Awaited<ReturnType<typeof requireRole>>,
  fd: FormData,
  isCreate: boolean,
  existing: Record<string, unknown> | null
): Promise<{ values: Record<string, unknown> } | { error: string }> {
  const title = txt(fd, 'title');
  const authorProfileId = txt(fd, 'author_id');
  if (!title || !authorProfileId || !isUuid(authorProfileId)) {
    return { error: 'Title and Author are required.' };
  }

  // Verify author profile exists via user-context RLS (`profiles_authenticated_select` allows all staff roles)
  const { data: authorRow } = await ctx.supabase
    .from('profiles')
    .select('id, legacy_id')
    .eq('id', authorProfileId)
    .limit(1)
    .maybeSingle();
  if (!authorRow) {
    return { error: 'Title and Author are required.' };
  }

  const statusRaw = txt(fd, 'status') || 'draft';
  const status = NEWS_STATUS_OPTIONS.some((s) => s.value === statusRaw) ? statusRaw : 'draft';

  // Verbatim legacy rule: "If status is 'Published' and this is empty, the current time will be used."
  const publishedInput = datetimeLocalToIso(fd, 'published_at');
  const publishedAt = publishedInput ?? (status === 'published' ? nowIso() : null);

  const feat = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'news');
  if (feat.error) return { error: feat.error };

  const featuredImage = feat.url ?? (existing ? sval(existing.featured_image) || null : null);
  const slug = isCreate
    ? await ensureUniqueSlug(ctx.supabase, 'news_articles', title)
    : sval(existing?.slug) || (await ensureUniqueSlug(ctx.supabase, 'news_articles', title));

  const legacyAuthorInt = (authorRow as unknown as { legacy_id: number | null }).legacy_id ?? (existing ? (existing.author_id ?? null) : null);

  const values: Record<string, unknown> = {
    title,
    slug,
    excerpt: optStr(fd, 'excerpt'),
    content: richHtml(fd, 'content'),
    featured_image: featuredImage,
    category: optStr(fd, 'category'),
    ministry: optStr(fd, 'ministry'),
    author_profile_id: authorProfileId,
    author_id: legacyAuthorInt === null || legacyAuthorInt === undefined ? null : Number(legacyAuthorInt),
    status,
    content_status: status,
    published_at: publishedAt,
    deleted_at: null,
    updated_by: ctx.profile ? ctx.user.id : null,
  };
  if (isCreate) values.created_by = ctx.profile ? ctx.user.id : null;
  return { values };
}

export async function createArticleAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const built = await buildNewsFields(ctx, fd, true, null);
    if ('error' in built) return { ok: false, message: built.error };
    const { data, error } = await ctx.supabase.from('news_articles').insert(built.values as never).select('id, slug').single();
    if (error || !data) return { ok: false, message: 'An error occurred. Please try again.' };
    const row = data as unknown as { id: string; slug: string };
    await writeAudit(ctx, 'create', 'news_articles', row.id, `Created news article: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/news', `/news/${row.slug}`]);
    return { ok: true, message: SUCCESS_MESSAGES.articleCreated };
  }, 'Error creating article.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/news/new', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateArticleAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/news/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'news_articles', idParam);
    if (!existing) return { ok: false, message: 'Article not found.' };
    const built = await buildNewsFields(ctx, fd, false, existing);
    if ('error' in built) return { ok: false, message: built.error };
    const { error } = await ctx.supabase.from('news_articles').update(built.values as never).eq('id', String(existing.id));
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    const slug = sval(existing.slug);
    await writeAudit(ctx, 'update', 'news_articles', String(existing.id), `Updated news article: ${sval(built.values.title)}`);
    revalidateMany([LIST_PATH, '/news', slug ? `/news/${slug}` : '/news']);
    return { ok: true, message: SUCCESS_MESSAGES.articleUpdated };
  }, 'Error updating article.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
