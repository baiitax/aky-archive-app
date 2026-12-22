import type { Metadata } from 'next';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { CouncilForm } from '@/components/admin/council-form';
import { createMeetingAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Council Meeting' };

export default async function NewMeetingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <CouncilForm action={createMeetingAction} isEdit={false} />
    </>
  );
}
