import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, CONTENT_ROLES, findAdminRow, sval, flashUrl, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { WeeklyRecapForm } from '@/components/admin/weekly-recap-form';
import { updateWeeklyRecapAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Weekly Recap' };

export default async function EditWeeklyRecapPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...CONTENT_ROLES);
  const { id } = await params;
  const sp = await searchParams;
  const row = await findAdminRow(ctx.supabase, 'weekly_recaps', id);
  if (!row) redirect(flashUrl('/admin/weekly-recap', 'error', 'Weekly recap not found.'));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <WeeklyRecapForm action={updateWeeklyRecapAction.bind(null, sval(row.id))} initial={row} isEdit={true} />
    </>
  );
}
