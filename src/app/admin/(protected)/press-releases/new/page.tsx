import type { Metadata } from 'next';
import { requireAdminPage, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PressForm } from '@/components/admin/press-form';
import { createPressReleaseAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Press Release' };

export default async function NewPressReleasePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;
  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <PressForm action={createPressReleaseAction} isEdit={false} />
    </>
  );
}
