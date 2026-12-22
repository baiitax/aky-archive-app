import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, CONTENT_ROLES, findAdminRow, sval, flashUrl, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { MinistryForm } from '@/components/admin/ministry-form';
import { updateMinistryAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Ministry' };

export default async function EditMinistryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...CONTENT_ROLES);
  const { id } = await params;
  const sp = await searchParams;
  const row = await findAdminRow(ctx.supabase, 'ministries', id);
  if (!row) redirect(flashUrl('/admin/ministries', 'error', 'Ministry not found.'));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <MinistryForm action={updateMinistryAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
