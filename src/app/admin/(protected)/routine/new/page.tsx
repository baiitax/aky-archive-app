import type { Metadata } from 'next';
import { requireAdminPage, CONTENT_ROLES, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { RoutineForm } from '@/components/admin/routine-form';
import { createRoutineAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add Routine Entry' };

export default async function NewRoutinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage(...CONTENT_ROLES);
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <RoutineForm action={createRoutineAction} isEdit={false} />
    </>
  );
}
