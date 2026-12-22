import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, CONTENT_ROLES, findAdminRow, sval, flashUrl, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { RoutineForm } from '@/components/admin/routine-form';
import { updateRoutineAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Routine Entry' };

export default async function EditRoutinePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...CONTENT_ROLES);
  const { id } = await params;
  const sp = await searchParams;
  const row = await findAdminRow(ctx.supabase, 'governor_routine_events', id);
  if (!row) redirect(flashUrl('/admin/routine', 'error', 'Invalid routine ID.'));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <RoutineForm action={updateRoutineAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
