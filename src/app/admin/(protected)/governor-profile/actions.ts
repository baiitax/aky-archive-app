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
  uploadSingleImageIfProvided,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { txt, richHtml } from '@/lib/admin/crud-helpers';
import { GOVERNOR_SEED_PROFILE } from '@/lib/legacy-content/governor';

export async function updateGovernorProfileAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const name = txt(fd, 'name');
    const title = txt(fd, 'title');
    if (!name || !title) {
      return { ok: false, message: 'Name and Title are required.' };
    }

    // Fetch existing governor profile row (by slug 'governor-profile', falling back to first non-deleted row)
    const { data: bySlug } = await ctx.supabase
      .from('governor_profile')
      .select('id, profile_image')
      .eq('slug', 'governor-profile')
      .is('deleted_at', null)
      .limit(1)
      .maybeSingle();

    let existing = bySlug as { id: string; profile_image: string | null } | null;
    if (!existing) {
      const { data: anyRow } = await ctx.supabase
        .from('governor_profile')
        .select('id, profile_image')
        .is('deleted_at', null)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();
      existing = (anyRow as { id: string; profile_image: string | null } | null) ?? null;
    }

    const up = await uploadSingleImageIfProvided(ctx, fd, 'profile_image', 'governor');
    if (up.error) return { ok: false, message: up.error };

    const profileImage = up.url || sval(existing?.profile_image) || GOVERNOR_SEED_PROFILE.profile_image;

    const baseFields = {
      name,
      title,
      profile_image: profileImage,
      biography: richHtml(fd, 'biography'),
      priorities: richHtml(fd, 'priorities'),
      content_status: 'published',
      deleted_at: null,
      updated_by: ctx.profile ? ctx.user.id : null,
    };

    let savedId = existing?.id ?? null;
    if (existing?.id) {
      const isCanonicalSlugRow = sval(bySlug?.id) === existing.id;
      const patch = isCanonicalSlugRow ? baseFields : { ...baseFields, slug: 'governor-profile' };
      const { error } = await ctx.supabase.from('governor_profile').update(patch as never).eq('id', existing.id);
      if (error) return { ok: false, message: 'Error updating profile.' };
    } else {
      const { data: ins, error } = await ctx.supabase
        .from('governor_profile')
        .insert({ ...baseFields, slug: 'governor-profile', created_by: ctx.profile ? ctx.user.id : null } as never)
        .select('id')
        .limit(1);
      if (error || !ins || ins.length === 0) return { ok: false, message: 'Error updating profile.' };
      savedId = sval((ins[0] as { id: unknown }).id);
    }

    await writeAudit(ctx, 'update', 'governor_profile', savedId, "Updated governor's profile");
    revalidateMany(['/meet-the-governor', '/admin/governor-profile', '/sitemap.xml']);
    return { ok: true, message: "Governor's profile updated successfully." };
  }, 'Error updating profile.');
  redirect(flashUrl('/admin/governor-profile', res.ok ? 'status' : 'error', res.message || 'Error updating profile.'));
}
