import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam, isUuid } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { CouncilForm } from '@/components/admin/council-form';
import { updateMeetingAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Council Meeting' };

export default async function EditMeetingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor');
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/council-meetings', 'error', 'Invalid meeting ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'council_meetings', id);
  if (!row) {
    redirect(flashUrl('/admin/council-meetings', 'error', 'Meeting not found.'));
  }

  return (
    <>
      <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
      <CouncilForm action={updateMeetingAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
