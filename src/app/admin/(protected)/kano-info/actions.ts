'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import {
  CONTENT_ROLES,
  flashUrl,
  runFormAction,
  writeAudit,
  revalidateMany,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { txt, linesToArray } from '@/lib/admin/crud-helpers';
import { findKanoSpec } from '@/lib/admin/kano-info-fields';
import { KANO_INFO_SEEDS } from '@/lib/legacy-content/kano-info';

export async function updateKanoInfoAction(pageKey: string, fd: FormData): Promise<void> {
  const spec = findKanoSpec(pageKey);
  const backPath = spec ? `/admin/kano-info/${pageKey}` : '/admin/kano-info';
  const res = await runFormAction(async (): Promise<ActionState> => {
    if (!spec) return { ok: false, message: 'Section not found.' };
    const ctx = await requireRole(...CONTENT_ROLES);

    const seedEntry = KANO_INFO_SEEDS.find((s) => s.page_key === pageKey);
    if (!seedEntry) return { ok: false, message: 'Section not found.' };

    const { data: existingRow } = await ctx.supabase
      .from('kano_info_sections')
      .select('id, slug, page_key, title, content')
      .eq('slug', pageKey)
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle();

    const edited: Record<string, unknown> = {};
    for (const f of spec.strings) {
      edited[f.key] = txt(fd, f.key);
    }
    for (const f of spec.arrays) {
      edited[f.key] = linesToArray(String(fd.get(f.key) ?? ''));
    }

    const existingContent =
      existingRow?.content && typeof existingRow.content === 'object' && !Array.isArray(existingRow.content)
        ? (existingRow.content as Record<string, unknown>)
        : {};

    // Preserve nested structures (`bullets`, `sections`, `cards`, `slides`, `landmarks`, `highlights`, `inlineCss`, `image`, etc.)
    const mergedContent: Record<string, unknown> = {
      ...(seedEntry.content as Record<string, unknown>),
      ...existingContent,
      ...edited,
    };

    const h1Val = sval(edited.h1) || sval(existingRow?.title) || seedEntry.title;
    mergedContent.h1 = h1Val;

    const payload = {
      slug: pageKey,
      page_key: pageKey,
      title: h1Val || seedEntry.title,
      content: mergedContent,
      content_status: 'published',
      deleted_at: null,
      updated_by: ctx.profile ? ctx.user.id : null,
    };

    const { error } = await ctx.supabase.from('kano_info_sections').upsert(payload as never, { onConflict: 'slug' });
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };

    await writeAudit(ctx, 'update', 'kano_info_sections', existingRow ? sval((existingRow as { id: unknown }).id) : null, `Updated Kano Info section: ${pageKey}`);
    revalidateMany([spec.publicPath, '/kano', '/admin/kano-info', backPath, '/sitemap.xml']);
    return { ok: true, message: 'Kano Info section updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
