import type { Metadata } from 'next';
import { requireAdminPage, CONTENT_ROLES, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { MinistryForm } from '@/components/admin/ministry-form';
import { createMinistryAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Ministry' };

export default async function NewMinistryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage(...CONTENT_ROLES);
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <MinistryForm action={createMinistryAction} isEdit={false} />
    </>
  );
}
