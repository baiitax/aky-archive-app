import type { Metadata } from 'next';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { VisitationForm } from '@/components/admin/visitation-form';
import { createVisitationAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Visitation' };

export default async function NewVisitationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <VisitationForm action={createVisitationAction} isEdit={false} />
    </>
  );
}
