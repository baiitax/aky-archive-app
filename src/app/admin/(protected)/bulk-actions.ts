'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import { roleHasPermission } from '@/lib/auth/permissions';
import {
  isUuid, isRedirectError, nowIso, revalidateMany, sval, writeAudit,
} from '@/lib/admin/server-helpers';
import { COMMENT_STATUS_OPTIONS, CONTACT_STATUS_OPTIONS, CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';

interface ContentTableConfig {
  table: string;
  label: string;
  titleCol: 'title' | 'name';
  listPath: string;
  publicPaths: string[];
  syncLegacyStatus?: boolean; // news_articles uses both `status` and `content_status`
}

const CONTENT_TABLES: Record<string, ContentTableConfig> = {
  projects: { table: 'projects', label: 'project', titleCol: 'title', listPath: '/admin/projects', publicPaths: ['/projects', '/'] },
  news_articles: { table: 'news_articles', label: 'news article', titleCol: 'title', listPath: '/admin/news', publicPaths: ['/news', '/'], syncLegacyStatus: true },
  press_releases: { table: 'press_releases', label: 'press release', titleCol: 'title', listPath: '/admin/press-releases', publicPaths: ['/press-releases', '/'] },
  council_meetings: { table: 'council_meetings', label: 'council meeting', titleCol: 'title', listPath: '/admin/council-meetings', publicPaths: ['/council-meetings', '/'] },
  governor_visitations: { table: 'governor_visitations', label: 'visitation', titleCol: 'title', listPath: '/admin/governor-visitations', publicPaths: ['/governor-visitations', '/'] },
  governors_gallery: { table: 'governors_gallery', label: 'gallery item', titleCol: 'title', listPath: '/admin/governors-gallery', publicPaths: ['/governors-gallery'] },
  video_gallery: { table: 'video_gallery', label: 'video item', titleCol: 'title', listPath: '/admin/video-gallery', publicPaths: ['/video-gallery'] },
  ministries: { table: 'ministries', label: 'ministry', titleCol: 'name', listPath: '/admin/ministries', publicPaths: ['/projects'] },
  governor_routine_events: { table: 'governor_routine_events', label: 'routine event', titleCol: 'title', listPath: '/admin/routine', publicPaths: ['/governors-routine'] },
  project_updates: { table: 'project_updates', label: 'project update', titleCol: 'title', listPath: '/admin/project-updates', publicPaths: ['/project-updates', '/projects'] },
  weekly_recaps: { table: 'weekly_recaps', label: 'weekly recap', titleCol: 'title', listPath: '/admin/weekly-recap', publicPaths: ['/weekly-recap'] },
};

function safeAdminReturn(raw: string, fallback: string): string {
  if (raw.startsWith('/admin') && !raw.startsWith('//') && !raw.includes('\\')) {
    return raw.split('?')[0];
  }
  return fallback;
}

function flashRedirect(base: string, ok: boolean, message: string): never {
  const clean = message.replace(/[<>]/g, '').slice(0, 240);
  redirect(`${base}?${ok ? 'msg' : 'err'}=${encodeURIComponent(clean)}`);
}

export async function bulkContentAction(fd: FormData): Promise<void> {
  const tableKey = String(fd.get('table') || '');
  const cfg = CONTENT_TABLES[tableKey];
  const op = String(fd.get('op') || '');
  const returnTo = safeAdminReturn(String(fd.get('returnTo') || ''), cfg?.listPath || '/admin');
  const ids = [...new Set(fd.getAll('ids').filter((v): v is string => typeof v === 'string' && isUuid(v)))].slice(0, 200);

  if (!cfg) flashRedirect('/admin', false, 'Unsupported bulk action target.');
  if (ids.length === 0) flashRedirect(returnTo, false, 'Select at least one item first.');

  const isDelete = op === 'delete';
  const statusValue = isDelete ? null : ({ publish: 'published', draft: 'draft', archive: 'archived' }[op] ?? null);

  if (!isDelete && !statusValue) {
    flashRedirect(returnTo, false, 'Invalid bulk operation.');
  }
  if (!isDelete && !CONTENT_STATUS_OPTIONS.some((s) => s.value === statusValue)) {
    flashRedirect(returnTo, false, 'Invalid content status.');
  }

  try {
    const ctx = await requireRole('super_admin', 'admin', 'editor');
    if (isDelete && !roleHasPermission(ctx.role, 'content.delete')) {
      flashRedirect(returnTo, false, 'You do not have permission to delete these items.');
    }
    if (!isDelete && !roleHasPermission(ctx.role, 'content.update')) {
      flashRedirect(returnTo, false, 'You do not have permission to update content status.');
    }

    // Capture before snapshot for audit diff
    const { data: beforeRowsRaw } = await ctx.supabase
      .from(cfg.table)
      .select(`id, ${cfg.titleCol}, content_status`)
      .in('id', ids)
      .is('deleted_at', null);
    const beforeRows = (beforeRowsRaw ?? []) as unknown as Record<string, unknown>[];
    if (beforeRows.length === 0) {
      flashRedirect(returnTo, false, `No ${cfg.label} records were found to update.`);
    }

    const nowIsoStr = nowIso();
    let payload: Record<string, unknown>;
    if (isDelete) {
      payload = { deleted_at: nowIsoStr, updated_at: nowIsoStr };
    } else {
      payload = { content_status: statusValue, updated_at: nowIsoStr };
      if (cfg.syncLegacyStatus) {
        payload.status = statusValue;
        if (statusValue === 'published') payload.published_at = nowIsoStr;
      }
    }

    const targetIds = beforeRows.map((r) => String(r.id));
    const { error } = await ctx.supabase.from(cfg.table).update(payload as never).in('id', targetIds);

    if (error) {
      flashRedirect(returnTo, false, `Could not update ${cfg.label} records. Please try again.`);
    }

    const afterSnapshot = targetIds.map((id) => {
      const b = beforeRows.find((r) => String(r.id) === id);
      return {
        id,
        title: sval(b?.[cfg.titleCol]),
        content_status: isDelete ? 'deleted (soft)' : statusValue,
        ...(isDelete ? { deleted_at: nowIsoStr } : {}),
      };
    });
    const beforeSnapshot = beforeRows.map((r) => ({
      id: sval(r.id),
      title: sval(r[cfg.titleCol]),
      content_status: sval(r.content_status),
      deleted_at: null,
    }));

    await writeAudit(
      ctx,
      isDelete ? `${cfg.table}.bulk_soft_delete` : `${cfg.table}.bulk_status`,
      cfg.table,
      null,
      isDelete
        ? `Moved ${targetIds.length} ${cfg.label}${targetIds.length === 1 ? '' : 's'} to trash`
        : `Set ${targetIds.length} ${cfg.label}${targetIds.length === 1 ? '' : 's'} to ${statusValue}`,
      { before: beforeSnapshot, after: afterSnapshot }
    );

    revalidateMany([cfg.listPath, ...cfg.publicPaths, '/admin', '/sitemap.xml']);
    flashRedirect(
      returnTo,
      true,
      isDelete
        ? `${targetIds.length} ${cfg.label}${targetIds.length === 1 ? '' : 's'} moved to trash.`
        : `${targetIds.length} ${cfg.label}${targetIds.length === 1 ? '' : 's'} set to ${statusValue}.`
    );
  } catch (err) {
    if (isRedirectError(err)) throw err;
    flashRedirect(returnTo, false, 'An unexpected error occurred. Please try again.');
  }
}

export async function bulkModerationAction(fd: FormData): Promise<void> {
  const kind = String(fd.get('kind') || '');
  const op = String(fd.get('op') || '');
  const base = kind === 'comments' ? '/admin/comments' : kind === 'messages' ? '/admin/contact-messages' : '/admin';
  const returnTo = safeAdminReturn(String(fd.get('returnTo') || ''), base);
  const ids = [...new Set(fd.getAll('ids').filter((v): v is string => typeof v === 'string' && isUuid(v)))].slice(0, 200);

  if (kind !== 'comments' && kind !== 'messages') flashRedirect('/admin', false, 'Unsupported moderation target.');
  if (ids.length === 0) flashRedirect(returnTo, false, 'Select at least one item first.');

  const isDelete = op === 'delete';
  const table = kind === 'comments' ? 'comments' : 'contact_messages';
  const validStatuses: readonly string[] = kind === 'comments'
    ? COMMENT_STATUS_OPTIONS.map((s) => s.value)
    : CONTACT_STATUS_OPTIONS.map((s) => s.value);

  if (!isDelete && !validStatuses.includes(op)) {
    flashRedirect(returnTo, false, 'Invalid moderation status.');
  }

  try {
    const ctx = isDelete
      ? await requireRole('super_admin', 'admin')
      : await requireRole('super_admin', 'admin', 'moderator');

    const canMod = roleHasPermission(ctx.role, kind === 'comments' ? 'comments.moderate' : 'messages.moderate');
    if (!isDelete && !canMod) {
      flashRedirect(returnTo, false, 'You do not have permission to moderate these items.');
    }

    const selCols = kind === 'comments' ? 'id, name, status' : 'id, subject, status';
    const { data: beforeRaw } = await ctx.supabase.from(table).select(selCols).in('id', ids);
    const beforeRows = (beforeRaw ?? []) as unknown as Record<string, unknown>[];
    if (beforeRows.length === 0) flashRedirect(returnTo, false, 'Selected items were not found.');

    const targetIds = beforeRows.map((r) => String(r.id));
    const { error } = isDelete
      ? await ctx.supabase.from(table).delete().in('id', targetIds)
      : await ctx.supabase.from(table).update({ status: op } as never).in('id', targetIds);

    if (error) flashRedirect(returnTo, false, 'An error occurred. Please try again.');

    const fieldKey = kind === 'comments' ? 'name' : 'subject';
    await writeAudit(
      ctx,
      isDelete ? `${table}.bulk_delete` : `${table}.bulk_status`,
      table,
      null,
      isDelete
        ? `Deleted ${targetIds.length} ${kind === 'comments' ? 'comment' : 'message'}${targetIds.length === 1 ? '' : 's'}`
        : `Set ${targetIds.length} ${kind === 'comments' ? 'comment' : 'message'}${targetIds.length === 1 ? '' : 's'} to ${op}`,
      {
        before: beforeRows.map((r) => ({ id: sval(r.id), title: sval(r[fieldKey]), status: sval(r.status) })),
        after: targetIds.map((id) => {
          const b = beforeRows.find((r) => String(r.id) === id);
          return { id, title: sval(b?.[fieldKey]), status: isDelete ? 'deleted' : op };
        }),
      }
    );

    revalidateMany([base, '/admin']);
    flashRedirect(
      returnTo,
      true,
      isDelete
        ? `${targetIds.length} item${targetIds.length === 1 ? '' : 's'} deleted.`
        : `${targetIds.length} item${targetIds.length === 1 ? '' : 's'} marked ${op}.`
    );
  } catch (err) {
    if (isRedirectError(err)) throw err;
    flashRedirect(returnTo, false, 'An unexpected error occurred. Please try again.');
  }
}
