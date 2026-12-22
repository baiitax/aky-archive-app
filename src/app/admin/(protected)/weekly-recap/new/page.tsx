import type { Metadata } from 'next';
import { requireAdminPage, CONTENT_ROLES, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { WeeklyRecapForm } from '@/components/admin/weekly-recap-form';
import { createWeeklyRecapAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add Weekly Recap' };

export default async function NewWeeklyRecapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage(...CONTENT_ROLES);
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <WeeklyRecapForm action={createWeeklyRecapAction} isEdit={false} />
    </>
  );
}
